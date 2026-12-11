
import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  ActivityIndicator,
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import type { AppStackParamList } from "../../navigation/AppNavigator";
import { getExams, type Exam } from "../../services/examService";
import { getToken } from "../../services/authService";
import { API_BASE_URL } from "../../config/api";

type Props = NativeStackScreenProps<AppStackParamList, "AllExams">;

const AllExamsScreen = ({ navigation }: Props) => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrolledIds, setEnrolledIds] = useState<string[]>([]);
  const [updatingExamId, setUpdatingExamId] = useState("");

  const loadExams = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      setError("");

      const data = await getExams(forceRefresh);
      setExams(Array.isArray(data) ? data : []);
      const token = await getToken();
      if (token) {
        const enrolledResponse = await fetch(`${API_BASE_URL}/api/v1/auth/enrolled-exams`, {
          headers: { Accept: "application/json", Authorization: `Bearer ${token}` },
        });
        const enrolledData = await enrolledResponse.json();
        if (enrolledResponse.ok && enrolledData.success) {
          setEnrolledIds(Array.isArray(enrolledData.exams) ? enrolledData.exams.map((exam: Exam) => exam._id) : []);
        }
      }
    } catch (err: any) {
      setError(err?.message || "Exams load nahi ho paaye.");
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleEnrollment = async (exam: Exam) => {
    setUpdatingExamId(exam._id);
    try {
      const token = await getToken();
      if (!token) throw new Error("Please sign in to add an exam.");
      const isEnrolled = enrolledIds.includes(exam._id);
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/enrolled-exams${isEnrolled ? `/${exam._id}` : ""}`, {
        method: isEnrolled ? "DELETE" : "POST",
        headers: { Accept: "application/json", Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        ...(isEnrolled ? {} : { body: JSON.stringify({ examId: exam._id }) }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Could not update your enrolled exams.");
      setEnrolledIds((current) => isEnrolled ? current.filter((id) => id !== exam._id) : [...current, exam._id]);
    } catch (err: any) {
      Alert.alert("Could not update exams", err?.message || "Please try again.");
    } finally {
      setUpdatingExamId("");
    }
  };

  useEffect(() => {
    loadExams();
  }, [loadExams]);

  const filteredExams = exams.filter((exam) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    return (
      (exam.name || "").toLowerCase().includes(query) ||
      (exam.shortName || "").toLowerCase().includes(query) ||
      (exam.description || "").toLowerCase().includes(query)
    );
  });

  const getEmoji = (shortName: string) => {
    const name = (shortName || "").toUpperCase();

    if (name.includes("GATE")) return "📚";
    if (name.includes("BPSC")) return "🏛️";
    if (name.includes("SSC")) return "💻";
    if (name.includes("UPSC")) return "🎓";
    if (name.includes("BANK") || name.includes("IBPS")) return "🏦";
    if (name.includes("RRB") || name.includes("RAILWAY")) return "🚆";
    if (name.includes("NEET")) return "🩺";
    if (name.includes("JEE")) return "🎓";

    return "📝";
  };

  return (
    <SafeAreaView edges={["left", "right"]} style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTextContainer}>
          <Text style={styles.title}>All Exams</Text>
          <Text style={styles.subtitle}>
            {exams.length} exams available
          </Text>
        </View>
      </View>

      <TextInput
        value={search}
        onChangeText={setSearch}
        placeholder="Search exams..."
        placeholderTextColor="#9CA3AF"
        style={styles.searchInput}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#6D28D9" />
          <Text style={styles.infoText}>Exams load ho rahe hain...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={() => loadExams(true)}>
            <Text style={styles.retryText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredExams}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              {search.trim() ? "Koi matching exam nahi mila." : "Abhi koi exam available nahi hai."}
            </Text>
          }
          renderItem={({ item, index }) => (
            <View style={styles.examCard}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.examMain}
                onPress={() => navigation.navigate("ExamDetails", { examId: item._id })}
              >
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: ["#DBEAFE", "#DCFCE7", "#FFEDD5", "#F3E8FF"][index % 4] },
                ]}
              >
                <Text style={styles.emoji}>
                  {getEmoji(item.shortName)}
                </Text>
              </View>

              <View style={styles.examInfo}>
                <Text style={styles.examShortName}>
                  {item.shortName || "Exam"}
                </Text>
                <Text style={styles.examName}>
                  {item.name}
                </Text>
                {!!item.description && (
                  <Text numberOfLines={2} style={styles.description}>
                    {item.description}
                  </Text>
                )}
              </View>

              <Text style={styles.arrow}>›</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.enrollButton, enrolledIds.includes(item._id) && styles.enrolledButton]}
                disabled={updatingExamId === item._id}
                onPress={() => toggleEnrollment(item)}
                activeOpacity={0.8}
              >
                <Text style={[styles.enrollButtonText, enrolledIds.includes(item._id) && styles.enrolledButtonText]}>
                  {updatingExamId === item._id ? "…" : enrolledIds.includes(item._id) ? "✓ Added" : "+ Add"}
                </Text>
              </TouchableOpacity>
            </View>
          )}
          refreshing={loading}
          onRefresh={() => loadExams(true)}
        />
      )}
    </SafeAreaView>
  );
};

export default AllExamsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#F0E9FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  backText: {
    fontSize: 32,
    lineHeight: 36,
    color: "#6D28D9",
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
    color: "#111827",
  },
  subtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 3,
  },
  searchInput: {
    marginHorizontal: 20,
    marginBottom: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 50,
    fontSize: 14,
    color: "#111827",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    flexGrow: 1,
  },
  examCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F1F5F9",
    elevation: 2,
  },
  examMain: { flexDirection: "row", alignItems: "center", padding: 14, paddingBottom: 10 },
  enrollButton: { alignSelf: "flex-end", backgroundColor: "#0A91A8", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8, marginHorizontal: 14, marginBottom: 12 },
  enrolledButton: { backgroundColor: "#E5F6EF" },
  enrollButtonText: { color: "#FFFFFF", fontSize: 11, fontWeight: "800" },
  enrolledButtonText: { color: "#168653" },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 13,
  },
  emoji: {
    fontSize: 25,
  },
  examInfo: {
    flex: 1,
  },
  examShortName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#111827",
  },
  examName: {
    fontSize: 12,
    color: "#4B5563",
    marginTop: 3,
  },
  description: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 4,
  },
  arrow: {
    fontSize: 28,
    color: "#9CA3AF",
    marginLeft: 8,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  infoText: {
    color: "#6B7280",
    marginTop: 12,
  },
  errorText: {
    color: "#DC2626",
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#6D28D9",
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 15,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  emptyText: {
    textAlign: "center",
    color: "#6B7280",
    marginTop: 40,
  },
});
