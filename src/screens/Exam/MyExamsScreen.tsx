import React, { useCallback, useState } from "react";
import { ActivityIndicator, Image, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AppStackParamList } from "../../navigation/AppNavigator";
import { API_BASE_URL } from "../../config/api";
import { getToken } from "../../services/authService";
import type { Exam } from "../../services/examService";
import AppHeader from "../../components/AppHeader";

type Props = NativeStackScreenProps<AppStackParamList, "MyExams">;

export default function MyExamsScreen({ navigation }: Props) {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const token = await getToken();
      if (!token) throw new Error("Sign in to view your added exams.");
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/enrolled-exams`, { headers: { Accept: "application/json", Authorization: `Bearer ${token}` } });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Could not load your exams.");
      setExams(Array.isArray(result.exams) ? result.exams : []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load your exams.");
    } finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return <><AppHeader navigation={navigation} /><SafeAreaView style={styles.safe} edges={["left", "right"]}>
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>
      <Text style={styles.kicker}>YOUR PREPARATION</Text>
      <Text style={styles.title}>My Exams</Text>
      <Text style={styles.subtitle}>Your added exams, subjects and test series in one place.</Text>
      {loading ? <View style={styles.state}><ActivityIndicator color="#0A91A8" /><Text style={styles.stateText}>Loading your exams…</Text></View> : error ? <View style={styles.emptyCard}><Text style={styles.emptyTitle}>Couldn’t load your exams</Text><Text style={styles.emptyText}>{error}</Text><TouchableOpacity style={styles.addButton} onPress={load}><Text style={styles.addButtonText}>Try again</Text></TouchableOpacity></View> : exams.length ? exams.map((exam, index) => <TouchableOpacity key={exam._id} style={styles.examCard} activeOpacity={0.82} onPress={() => navigation.navigate("ExamDetails", { examId: exam._id })}>
        <View style={[styles.examIcon, { backgroundColor: ["#DDF6FA", "#E8E5FF", "#E1F5E9", "#FFF0D8"][index % 4] }]}>{exam.logo ? <Image source={{ uri: exam.logo }} style={styles.examLogo} /> : <Text style={styles.examIconText}>✦</Text>}</View>
        <View style={styles.examCopy}><Text style={styles.examShort}>{exam.shortName || "Enrolled exam"}</Text><Text style={styles.examName} numberOfLines={2}>{exam.name}</Text><Text style={styles.examAction}>Open exam &amp; tests  ›</Text></View>
        <Text style={styles.chevron}>›</Text>
      </TouchableOpacity>) : <View style={styles.emptyCard}><View style={styles.emptyIcon}><Text style={styles.emptyIconText}>＋</Text></View><Text style={styles.emptyTitle}>No exams added yet</Text><Text style={styles.emptyText}>Add an exam to keep its test series close at hand.</Text><TouchableOpacity style={styles.addButton} onPress={() => navigation.navigate("AllExams")}><Text style={styles.addButtonText}>＋ Add Exam</Text></TouchableOpacity></View>}
      {!!exams.length && <TouchableOpacity style={styles.secondaryAddButton} onPress={() => navigation.navigate("AllExams")}><Text style={styles.secondaryAddText}>＋ Add another exam</Text></TouchableOpacity>}
    </ScrollView>
  </SafeAreaView></>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6FAFC" },
  content: { padding: 20, paddingBottom: 36 },
  kicker: { marginTop: 8, color: "#07899F", fontSize: 10, fontWeight: "900", letterSpacing: 1.5 },
  title: { marginTop: 8, color: "#16263A", fontSize: 27, fontWeight: "900" },
  subtitle: { marginTop: 6, marginBottom: 22, color: "#718096", fontSize: 13, lineHeight: 19 },
  state: { minHeight: 170, alignItems: "center", justifyContent: "center", gap: 12 },
  stateText: { color: "#718096", fontSize: 12 },
  examCard: { flexDirection: "row", alignItems: "center", gap: 13, padding: 15, marginBottom: 11, borderRadius: 17, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E1EBEF", elevation: 2 },
  examIcon: { width: 48, height: 48, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  examLogo: { width: 30, height: 30, resizeMode: "contain" },
  examIconText: { color: "#07899F", fontSize: 22, fontWeight: "900" },
  examCopy: { flex: 1, minWidth: 0 },
  examShort: { color: "#07899F", fontSize: 10, fontWeight: "900", letterSpacing: 0.4 },
  examName: { marginTop: 4, color: "#1D2B3E", fontSize: 14, fontWeight: "800" },
  examAction: { marginTop: 7, color: "#07899F", fontSize: 10, fontWeight: "800" },
  chevron: { color: "#88A0AF", fontSize: 26 },
  emptyCard: { alignItems: "center", padding: 24, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E1EBEF" },
  emptyIcon: { width: 48, height: 48, marginBottom: 12, alignItems: "center", justifyContent: "center", borderRadius: 16, backgroundColor: "#DDF6FA" },
  emptyIconText: { color: "#07899F", fontSize: 25 },
  emptyTitle: { color: "#1D2B3E", fontSize: 15, fontWeight: "900" },
  emptyText: { marginTop: 7, color: "#718096", fontSize: 12, lineHeight: 18, textAlign: "center" },
  addButton: { marginTop: 18, paddingHorizontal: 18, minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: "#0A91A8" },
  addButtonText: { color: "#FFFFFF", fontSize: 12, fontWeight: "900" },
  secondaryAddButton: { alignSelf: "flex-start", marginTop: 7, paddingHorizontal: 14, minHeight: 40, justifyContent: "center", borderRadius: 11, backgroundColor: "#E2F5F7" },
  secondaryAddText: { color: "#087D96", fontSize: 11, fontWeight: "800" },
});
