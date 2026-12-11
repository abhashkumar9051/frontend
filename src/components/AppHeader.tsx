import React, { useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import type { NavigationProp } from "@react-navigation/native";
import { useSelector } from "react-redux";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { RootState } from "../redux/store";
import type { AppStackParamList } from "../navigation/AppNavigator";
import AppDrawer from "./AppDrawer";

export default function AppHeader({ navigation }: { navigation: NavigationProp<AppStackParamList> }) {
  const user = useSelector((state: RootState) => state.auth.user);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const insets = useSafeAreaInsets();

  return <>
    <AppDrawer visible={drawerVisible} onClose={() => setDrawerVisible(false)} navigation={navigation} />
    <View style={[styles.header, { paddingTop: insets.top + 9 }]}>
      <TouchableOpacity style={styles.menuButton} onPress={() => setDrawerVisible(true)} accessibilityRole="button" accessibilityLabel="Open navigation menu">
        <View style={styles.menuLines}><View style={styles.menuLine} /><View style={styles.menuLine} /><View style={styles.menuLine} /></View>
      </TouchableOpacity>
      <Text style={styles.brandMark}>G</Text>
      <View style={styles.brandCopy}>
        <Text style={styles.brandName}>GenZExam</Text>
        <Text style={styles.brandTagline}>Test Series · Practice · Succeed</Text>
      </View>
      <TouchableOpacity style={styles.profileButton} activeOpacity={0.8} onPress={() => navigation.navigate("Profile")} accessibilityRole="button" accessibilityLabel="Open profile">
        {user?.profileImage ? <Image source={{ uri: user.profileImage }} style={styles.profileImage} /> : <Text style={styles.profileInitial}>{user?.name?.trim()?.charAt(0)?.toUpperCase() || "S"}</Text>}
      </TouchableOpacity>
    </View>
  </>;
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 13, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FBFEFF", borderBottomWidth: 1, borderBottomColor: "#DCECEF", zIndex: 5, elevation: 4, shadowColor: "#18344A", shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.06, shadowRadius: 8 },
  menuButton: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#102238", borderWidth: 1, borderColor: "#1E3B53" },
  menuLines: { width: 19, gap: 4 },
  menuLine: { width: 19, height: 2, borderRadius: 2, backgroundColor: "#65D8E1" },
  brandMark: { width: 40, height: 40, borderRadius: 13, overflow: "hidden", backgroundColor: "#0AAFC4", color: "#FFFFFF", textAlign: "center", textAlignVertical: "center", fontSize: 23, fontWeight: "900" },
  brandCopy: { flex: 1, minWidth: 0 },
  brandName: { color: "#15273A", fontSize: 20, fontWeight: "900", letterSpacing: -0.5 },
  brandTagline: { color: "#71869B", fontSize: 9, marginTop: 2, fontWeight: "600" },
  profileButton: { width: 46, height: 46, borderRadius: 23, overflow: "hidden", alignItems: "center", justifyContent: "center", backgroundColor: "#DDF5F7", borderWidth: 2, borderColor: "#FFFFFF", elevation: 2 },
  profileImage: { width: "100%", height: "100%", borderRadius: 25 },
  profileInitial: { color: "#087D96", fontSize: 18, fontWeight: "900" },
});
