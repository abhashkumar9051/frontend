

import React, { useEffect, useState } from "react";

import {
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from "react-native";

import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useDispatch } from "react-redux";
import {
  loginSuccess,
} from "../../redux/slices/authSlice";

import {
  saveSession,
} from "../../services/authService";

import {
  signInWithGoogle,
} from "../../services/googleAuthService";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import { API_BASE_URL } from "../../config/api";


type Props = NativeStackScreenProps<
  AuthStackParamList,
  "Login"
>;


const API_URL = API_BASE_URL;

function AuthMethodIcon({ type, active = false }: { type: "email" | "mobile"; active?: boolean }) {
  if (type === "email") {
    const color = active ? "#FFFFFF" : "#171626";
    return <View style={[styles.authMailIcon, { borderColor: color }]}><View style={[styles.authMailFoldLeft, { borderColor: color }]} /><View style={[styles.authMailFoldRight, { borderColor: color }]} /></View>;
  }
  return <Text style={[styles.methodTabIcon, active && styles.methodTabTextActive]}>📞︎</Text>;
}


const LoginScreen = ({ navigation }: Props) => {
  const dispatch = useDispatch();
  const [mobileNumber, setMobileNumber] = useState("");
  const [method, setMethod] = useState<"email" | "mobile">("email");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [usernameState, setUsernameState] = useState<"idle" | "checking" | "available" | "taken" | "invalid" | "error">("idle");
  const [isLoading, setIsLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);

  useEffect(() => {
    if (!isSignup || method !== "email" || !username) { setUsernameState("idle"); return; }
    const normalized = username.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9_.]{2,19}$/.test(normalized)) { setUsernameState("invalid"); return; }
    setUsernameState("checking");
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`${API_URL}/api/v1/auth/username-availability?username=${encodeURIComponent(normalized)}`);
        const result = await response.json();
        if (active) setUsernameState(response.ok && result.available ? "available" : response.ok ? "taken" : "error");
      } catch { if (active) setUsernameState("error"); }
    }, 350);
    return () => { active = false; clearTimeout(timer); };
  }, [isSignup, method, username]);

  const handleMobileChange = (value: string) => setMobileNumber(value.replace(/\D/g, "").slice(0, 10));

  const handleMobileLogin = async () => {
    if (otpSent) return;
    if (!/^[6-9]\d{9}$/.test(mobileNumber)) { Alert.alert("Invalid mobile number", "Enter a valid 10-digit Indian mobile number."); return; }
    try {
      setIsLoading(true);
      const response = await fetch(`${API_URL}/api/v1/auth/send-otp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mobileNumber }) });
      const data = await response.json();
      if (!response.ok) { Alert.alert("Unable to continue", data.message || "Could not send OTP."); return; }
      navigation.navigate("OTP", { mobileNumber });
    } catch { Alert.alert("Connection error", "Unable to connect to server."); }
    finally { setIsLoading(false); }
  };

  const handleEmailLogin = async () => {
    if (forgotMode) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { Alert.alert("Enter your email", "Use the email linked to your account."); return; }
      try {
        setIsLoading(true);
        const response = await fetch(`${API_URL}/api/v1/auth/forgot-password`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email.trim().toLowerCase() }) });
        const data = await response.json();
        if (!response.ok) { Alert.alert("Could not send reset link", data.message || "Please try again later."); return; }
        Alert.alert("Check your email", data.message || "If an account exists for this email, a reset link has been sent.");
      } catch { Alert.alert("Connection error", "Could not send reset link."); }
      finally { setIsLoading(false); }
      return;
    }
    const validUsername = /^[a-z0-9][a-z0-9_.]{2,19}$/.test(username.trim().toLowerCase());
    if ((isSignup && (!name.trim() || !validUsername || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) || (!isSignup && !email.trim()) || password.length < 8) {
      Alert.alert("Check your details", isSignup ? "Enter your name, a valid username, email and password (at least 8 characters)." : "Enter your email or username and password (at least 8 characters)."); return;
    }
    try {
      setIsLoading(true);
      const response = await fetch(`${API_URL}/api/v1/auth/${isSignup ? "signup" : "login"}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isSignup ? { name: name.trim(), username: username.trim().toLowerCase(), email: email.trim().toLowerCase(), password } : { identifier: email.trim().toLowerCase(), password }),
      });
      const data = await response.json();
      if (!response.ok) { Alert.alert(isSignup ? "Unable to sign up" : "Unable to log in", data.message || "Please check your details."); return; }
      if (!data.token || !data.user) throw new Error("Invalid server response.");
      await saveSession(data.token, data.user);
      dispatch(loginSuccess({ token: data.token, user: data.user, initialRoute: "Home" }));
    } catch (error: any) { Alert.alert("Connection error", error?.message || "Unable to connect to server."); }
    finally { setIsLoading(false); }
  };

  const handleGoogleLogin = async () => {
    try {
      setIsLoading(true);
      const googleResult = await signInWithGoogle();
      const response = await fetch(`${API_URL}/api/v1/auth/google`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: googleResult.idToken }) });
      const data = await response.json();
      if (!response.ok) { Alert.alert("Google Login Failed", data.message || "Unable to login with Google."); return; }
      if (!data.token || !data.user) throw new Error("Invalid server response.");
      await saveSession(data.token, data.user);
      dispatch(loginSuccess({ token: data.token, user: data.user, initialRoute: "Home" }));
    } catch (error: any) { Alert.alert("Google Sign-In Failed", error?.message || "Something went wrong."); }
    finally { setIsLoading(false); }
  };

  return (
    <SafeAreaView style={styles.authSafeArea}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.authRoot}>
          <View pointerEvents="none" style={styles.authTopShape} />
          <View pointerEvents="none" style={styles.authBottomShape} />
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.authScroll}>
            <View style={styles.authContent}>
              <Text style={styles.authTitle}>{forgotMode ? "Reset your password" : isSignup ? "Create your account" : "Log in to your account"}</Text>
              <View style={styles.methodTabs}>
                <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: method === "email" }} style={[styles.methodTab, method === "email" && styles.methodTabActive]} onPress={() => setMethod("email")}><AuthMethodIcon type="email" active={method === "email"}/><Text style={[styles.methodTabText, method === "email" && styles.methodTabTextActive]}>Email</Text></TouchableOpacity>
                <TouchableOpacity accessibilityRole="tab" accessibilityState={{ selected: method === "mobile" }} style={[styles.methodTab, method === "mobile" && styles.methodTabActive]} onPress={() => setMethod("mobile")}><AuthMethodIcon type="mobile" active={method === "mobile"}/><Text style={[styles.methodTabText, method === "mobile" && styles.methodTabTextActive]}>Mobile</Text></TouchableOpacity>
                <TouchableOpacity accessibilityRole="tab" style={styles.methodTab} onPress={handleGoogleLogin}><Text style={[styles.methodTabIcon, styles.googleTabIcon]}>G</Text><Text style={styles.methodTabText}>Google</Text></TouchableOpacity>
              </View>
              {method === "email" ? <>
                {isSignup && !forgotMode && <>
                  <Text style={styles.authLabel}>Full name</Text>
                  <TextInput value={name} onChangeText={setName} placeholder="Enter your name" placeholderTextColor="#858197" autoComplete="name" style={styles.authInput} />
                  <Text style={styles.authLabel}>Username</Text>
                  <TextInput value={username} onChangeText={value => setUsername(value.replace(/\s/g, ""))} placeholder="Choose a username" placeholderTextColor="#858197" autoCapitalize="none" autoComplete="username" maxLength={20} style={styles.authInput} />
                  {usernameState !== "idle" && <Text style={[styles.usernameAvailability, usernameState === "available" ? styles.usernameAvailable : usernameState === "taken" || usernameState === "invalid" ? styles.usernameUnavailable : styles.usernamePending]}>{usernameState === "checking" ? "Checking availability…" : usernameState === "available" ? "✓ Username available" : usernameState === "taken" ? "✕ Username already taken" : usernameState === "invalid" ? "Use 3–20 letters, numbers, dots or underscores." : "Could not check. Try again."}</Text>}
                </>}
                <Text style={styles.authLabel}>{forgotMode || isSignup ? "Email address" : "Email or username"}</Text>
                <TextInput value={email} onChangeText={setEmail} placeholder={forgotMode || isSignup ? "Enter your email" : "Enter your email or username"} placeholderTextColor="#9B99A7" keyboardType={forgotMode || isSignup ? "email-address" : "default"} autoCapitalize="none" autoComplete={forgotMode || isSignup ? "email" : "username"} style={styles.authInput} />
                {!forgotMode && <>
                  <Text style={styles.authLabel}>Password</Text>
                  <View style={styles.authPasswordInput}><TextInput value={password} onChangeText={setPassword} placeholder="Enter your password" placeholderTextColor="#9B99A7" secureTextEntry={!showPassword} autoCapitalize="none" autoComplete={isSignup ? "new-password" : "current-password"} style={styles.authInputInline} /><TouchableOpacity accessibilityRole="button" accessibilityLabel={showPassword ? "Hide password" : "Show password"} onPress={() => setShowPassword(value => !value)}><View style={styles.passwordEye}><Text style={styles.eyeIcon}>◉</Text>{!showPassword && <View style={styles.passwordEyeSlash}/>}</View></TouchableOpacity></View>
                  {!isSignup && <View style={styles.authOptions}><TouchableOpacity style={styles.rememberTouchable} onPress={() => setRememberMe(value => !value)}><View style={[styles.rememberBox, rememberMe && styles.rememberBoxChecked]}>{rememberMe && <Text style={styles.rememberCheck}>✓</Text>}</View><Text style={styles.rememberText}>Remember me</Text></TouchableOpacity><Text style={styles.forgotText} onPress={() => setForgotMode(true)}>Forgot password?</Text></View>}
                </>}
                <TouchableOpacity activeOpacity={0.85} disabled={isLoading || (isSignup && usernameState !== "available")} onPress={handleEmailLogin} style={[styles.authPrimaryButton, isSignup && usernameState !== "available" && styles.signupDisabled]}>{isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.authPrimaryText}>{forgotMode ? "Send reset link" : isSignup ? "Sign Up" : "Log In"}</Text>}</TouchableOpacity>
                {forgotMode ? <Text style={styles.authBottomPrompt} onPress={() => setForgotMode(false)}>Back to log in</Text> : <Text style={styles.authBottomPrompt}>{isSignup ? "Already have an account? " : "Don’t have an account? "}<Text style={styles.forgotText} onPress={() => setIsSignup(value => !value)}>{isSignup ? "Log In" : "Sign Up"}</Text></Text>}
              </> : <>
                <Text style={styles.authLabel}>{otpSent ? "Verification code" : "Mobile number"}</Text>
                <View style={styles.authInputRow}><Text style={styles.authCountryCode}>🇮🇳  +91</Text><TextInput value={mobileNumber} onChangeText={handleMobileChange} placeholder="Enter mobile number" placeholderTextColor="#9B99A7" keyboardType="number-pad" maxLength={10} style={styles.authInputInline} /></View>
                <TouchableOpacity activeOpacity={0.85} disabled={isLoading || mobileNumber.length !== 10} onPress={handleMobileLogin} style={styles.authPrimaryButton}>{isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.authPrimaryText}>Continue with Mobile</Text>}</TouchableOpacity>
              </>}
              <View style={styles.authDivider}><View style={styles.authDividerLine}/><Text style={styles.authDividerText}>or</Text><View style={styles.authDividerLine}/></View>
              <TouchableOpacity activeOpacity={0.85} style={styles.authGoogleButton} onPress={handleGoogleLogin}><Text style={styles.authGoogleG}>G</Text><Text style={styles.authGoogleText}>Continue with Google</Text></TouchableOpacity>
              <Text style={styles.authLegalText}>By continuing, you agree to our <Text style={styles.authLegalLink} onPress={() => navigation.navigate("LegalInfo", { type: "terms" })}>Terms &amp; Conditions</Text> and acknowledge our <Text style={styles.authLegalLink} onPress={() => navigation.navigate("LegalInfo", { type: "privacy" })}>Privacy Policy</Text>.</Text>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default LoginScreen;


/* ================================================= */
/*                     STYLES                        */
/* ================================================= */

const styles = StyleSheet.create({

  flex: {
    flex: 1,
  },


  safeArea: {
    flex: 1,
    backgroundColor: "#F7F8FC",
  },


  scrollContent: {
    flexGrow: 1,
    paddingBottom: 25,
  },


  /* ================================================= */
  /*                    TOP SECTION                    */
  /* ================================================= */

  topSection: {
    backgroundColor: "#6D28D9",
    minHeight: 310,
    paddingHorizontal: 24,
    paddingTop: 25,
    paddingBottom: 45,
    overflow: "hidden",

    borderBottomLeftRadius: 38,
    borderBottomRightRadius: 38,
  },


  circleOne: {
    position: "absolute",
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: "#6366F1",
    right: -75,
    top: -65,
    opacity: 0.55,
  },


  circleTwo: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#818CF8",
    left: -65,
    bottom: -50,
    opacity: 0.35,
  },


  brandRow: {
    flexDirection: "row",
    alignItems: "center",
  },


  logoBox: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },


  logoLetter: {
    fontSize: 26,
    fontWeight: "900",
    color: "#6D28D9",
  },


  brandName: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 0.2,
  },


  brandTagline: {
    color: "#C7D2FE",
    fontSize: 9,
    marginTop: 2,
    letterSpacing: 0.4,
  },


  heroContent: {
    marginTop: 43,
  },


  heroSmallText: {
    color: "#C7D2FE",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 9,
  },


  heroTitle: {
    color: "#FFFFFF",
    fontSize: 29,
    fontWeight: "800",
    lineHeight: 34,
  },


  heroTitleAccent: {
    color: "#DDD6FE",
    fontSize: 29,
    fontWeight: "800",
    lineHeight: 34,
  },


  heroDescription: {
    color: "#E0E7FF",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 11,
    maxWidth: 315,
  },


  /* ================================================= */
  /*                    LOGIN CARD                     */
  /* ================================================= */

  loginCard: {
    backgroundColor: "#FFFFFF",

    marginHorizontal: 18,
    marginTop: -28,

    borderRadius: 25,

    paddingHorizontal: 20,
    paddingVertical: 23,

    borderWidth: 1,
    borderColor: "#EEF0F5",

    shadowColor: "#111827",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.09,
    shadowRadius: 18,
    elevation: 8,
  },


  loginTitle: {
    color: "#111827",
    fontSize: 22,
    fontWeight: "800",
  },


  loginSubtitle: {
    color: "#71717A",
    fontSize: 12,
    marginTop: 5,
    marginBottom: 22,
  },


  /* ================================================= */
  /*                 MOBILE INPUT                     */
  /* ================================================= */

  fieldLabel: {
    color: "#27272A",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },


  phoneInput: {
    height: 57,
    borderWidth: 1,
    borderColor: "#E4E4E7",
    borderRadius: 15,

    flexDirection: "row",
    alignItems: "center",

    backgroundColor: "#FAFAFA",
  },


  phoneInputActive: {
    borderColor: "#818CF8",
    backgroundColor: "#FAFAFF",
  },


  countryBox: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 13,
    paddingRight: 10,
  },


  flag: {
    fontSize: 18,
    marginRight: 6,
  },


  countryCode: {
    color: "#27272A",
    fontSize: 14,
    fontWeight: "700",
  },


  verticalLine: {
    height: 25,
    width: 1,
    backgroundColor: "#E4E4E7",
  },


  mobileTextInput: {
    flex: 1,
    height: "100%",
    paddingHorizontal: 12,

    color: "#18181B",
    fontSize: 15,
    fontWeight: "500",
  },


  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#22C55E",

    justifyContent: "center",
    alignItems: "center",

    marginRight: 12,
  },


  checkText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
  },


  /* ================================================= */
  /*                 CONTINUE BUTTON                  */
  /* ================================================= */

  continueButton: {
    height: 56,
    borderRadius: 15,

    backgroundColor: "#C7D2FE",

    marginTop: 16,

    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },


  continueButtonActive: {
    backgroundColor: "#6D28D9",

    shadowColor: "#6D28D9",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },


  continueText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },


  continueArrow: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "500",
    marginLeft: 10,
  },


  /* ================================================= */
  /*                    DIVIDER                       */
  /* ================================================= */

  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 21,
  },


  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E4E4E7",
  },


  orContainer: {
    paddingHorizontal: 13,
  },


  orText: {
    color: "#A1A1AA",
    fontSize: 10,
    fontWeight: "800",
  },


  /* ================================================= */
  /*                    GOOGLE                        */
  /* ================================================= */

  googleButton: {
    height: 55,
    borderRadius: 15,

    borderWidth: 1,
    borderColor: "#D4D4D8",

    backgroundColor: "#FFFFFF",

    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },


  googleLogo: {
    width: 30,
    height: 30,

    borderRadius: 15,

    justifyContent: "center",
    alignItems: "center",

    marginRight: 9,
  },


  googleG: {
    fontSize: 21,
    fontWeight: "900",
    color: "#4285F4",
  },


  googleText: {
    color: "#27272A",
    fontSize: 14,
    fontWeight: "700",
  },


  /* ================================================= */
  /*                  SECURITY                        */
  /* ================================================= */

  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",

    marginTop: 18,
  },


  lockCircle: {
    width: 25,
    height: 25,
    borderRadius: 12.5,

    backgroundColor: "#F0FDF4",

    justifyContent: "center",
    alignItems: "center",

    marginRight: 7,
  },


  lockIcon: {
    fontSize: 11,
  },


  securityText: {
    color: "#71717A",
    fontSize: 10,
  },


  /* ================================================= */
  /*                     TERMS                        */
  /* ================================================= */

  termsText: {
    color: "#A1A1AA",
    fontSize: 9.5,
    lineHeight: 15,

    textAlign: "center",

    marginTop: 17,
  },


  termsLink: {
    color: "#6D28D9",
    fontWeight: "700",
  },


  /* ================================================= */
  /*                   BOTTOM                         */
  /* ================================================= */

  bottomSection: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",

    marginTop: 22,
    paddingHorizontal: 15,
  },


  trustItem: {
    flexDirection: "row",
    alignItems: "center",
  },


  trustIcon: {
    fontSize: 11,
    marginRight: 4,
  },


  trustText: {
    color: "#71717A",
    fontSize: 9,
    fontWeight: "600",
  },


  trustDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: "#D4D4D8",
    marginHorizontal: 9,
  },


  methodTabs: { flexDirection: "row", borderWidth: 1, borderColor: "#E8E4EE", borderRadius: 13, overflow: "hidden", marginBottom: 22, backgroundColor: "#FAF9FC" },
  methodTab: { flex: 1, minHeight: 58, flexDirection: "column", gap: 3, alignItems: "center", justifyContent: "center", borderRightWidth: 1, borderRightColor: "#E8E4EE" },
  methodTabActive: { backgroundColor: "#6418D2" },
  methodTabText: { color: "#211B2C", fontSize: 13, fontWeight: "700" },
  methodTabIcon: { color: "#211B2C", fontSize: 23, lineHeight: 26, fontWeight: "500" },
  googleTabIcon: { color: "#4285F4", fontWeight: "900" },
  methodTabTextActive: { color: "#FFFFFF" },
  emailField: { height: 52, borderWidth: 1, borderColor: "#E5E4EA", borderRadius: 11, paddingHorizontal: 14, color: "#171626", marginBottom: 12, fontSize: 15 },
  emailOptions: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginVertical: 3 },
  rememberText: { color: "#201B2B", fontSize: 12 },
  forgotText: { color: "#6418D2", fontSize: 12, fontWeight: "700" },
  mobileSignupPrompt: { textAlign: "center", color: "#4B4653", fontSize: 12, marginTop: 15 },
  usernameAvailability: { fontSize: 12, fontWeight: "700", marginTop: -7, marginBottom: 10, marginLeft: 3 },
  usernameAvailable: { color: "#16834A" },
  usernameUnavailable: { color: "#BD3F3B" },
  usernamePending: { color: "#788397" },
  signupDisabled: { opacity: 0.55 },
  authSafeArea: { flex: 1, backgroundColor: "#FAF9FE" },
  authRoot: { flex: 1, overflow: "hidden", backgroundColor: "#FAF9FE" },
  authTopShape: { position: "absolute", width: 270, height: 270, borderRadius: 150, left: -118, top: -155, backgroundColor: "#E9DAFF" },
  authBottomShape: { position: "absolute", width: 470, height: 130, borderRadius: 240, left: -90, bottom: -88, backgroundColor: "#E5D2FF", transform: [{ rotate: "-7deg" }] },
  authScroll: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 25, paddingTop: 66, paddingBottom: 36 },
  authContent: { width: "100%", maxWidth: 480, alignSelf: "center" },
  authTitle: { color: "#111322", textAlign: "center", fontSize: 31, lineHeight: 38, letterSpacing: -0.8, fontWeight: "800", marginBottom: 56 },
  authSubtitle: { color: "#676778", textAlign: "center", fontSize: 15, lineHeight: 22, marginTop: 5 },
  authLabel: { color: "#29283A", fontSize: 13, fontWeight: "700", marginTop: 12, marginBottom: 7 },
  authInput: { height: 58, borderWidth: 1, borderColor: "#E1DEE9", backgroundColor: "#FFFFFF", borderRadius: 15, paddingHorizontal: 16, color: "#171626", fontSize: 15, marginBottom: 6 },
  authInputRow: { minHeight: 59, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#E1DEE9", backgroundColor: "#FFFFFF", borderRadius: 15, paddingHorizontal: 15, marginTop: 12 },
  authInputInline: { flex: 1, minWidth: 0, height: 58, color: "#171626", fontSize: 15, paddingHorizontal: 11 },
  authPasswordInput: { minHeight: 59, flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#E1DEE9", backgroundColor: "#FFFFFF", borderRadius: 15, paddingHorizontal: 15 },
  passwordEye: { width: 25, height: 25, alignItems: "center", justifyContent: "center" },
  eyeIcon: { color: "#242236", fontSize: 20, lineHeight: 23 },
  passwordEyeSlash: { position: "absolute", width: 26, height: 1.7, backgroundColor: "#242236", transform: [{ rotate: "45deg" }] },
  authOptions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 19, marginBottom: 5 },
  rememberTouchable: { flexDirection: "row", alignItems: "center", gap: 8 },
  rememberBox: { width: 20, height: 20, borderWidth: 1.5, borderColor: "#262436", borderRadius: 4, alignItems: "center", justifyContent: "center" },
  rememberBoxChecked: { backgroundColor: "#6418D2", borderColor: "#6418D2" },
  rememberCheck: { color: "#FFFFFF", fontSize: 14, lineHeight: 17, fontWeight: "800" },
  authPrimaryButton: { minHeight: 57, backgroundColor: "#5B12D5", borderRadius: 15, alignItems: "center", justifyContent: "center", marginTop: 23 },
  authPrimaryText: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  authDivider: { flexDirection: "row", alignItems: "center", gap: 14, marginTop: 27, marginBottom: 18 },
  authDividerLine: { flex: 1, height: 1, backgroundColor: "#DDD9E6" },
  authDividerText: { color: "#171626", fontSize: 14, fontWeight: "700" },
  authGoogleButton: { minHeight: 58, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 15, borderWidth: 1, borderColor: "#DEDCE5", backgroundColor: "#FFFFFF", borderRadius: 15 },
  authGoogleG: { color: "#4285F4", fontSize: 28, fontWeight: "900" },
  authGoogleText: { color: "#171626", fontSize: 15, fontWeight: "700" },
  authBottomPrompt: { color: "#171626", textAlign: "center", fontSize: 14, marginTop: 27 },
  authCountryCode: { color: "#29283A", fontSize: 14, fontWeight: "700", paddingRight: 11, borderRightWidth: 1, borderRightColor: "#E3E0EA" },
  authMailIcon: { width: 24, height: 18, borderWidth: 1.8, borderRadius: 3, overflow: "hidden", marginBottom: 3 },
  authMailFoldLeft: { position: "absolute", width: 13, height: 1, borderTopWidth: 1.6, left: 0, top: 3, transform: [{ rotate: "32deg" }] },
  authMailFoldRight: { position: "absolute", width: 13, height: 1, borderTopWidth: 1.6, right: 0, top: 3, transform: [{ rotate: "-32deg" }] },
  authLegalText: { color: "#777487", textAlign: "center", fontSize: 11, lineHeight: 17, marginTop: 24, paddingHorizontal: 5 },
  authLegalLink: { color: "#5B12D5", fontWeight: "700" },
  version: {
    textAlign: "center",
    color: "#C4C4CC",
    fontSize: 8,
    marginTop: 12,
  },

});
