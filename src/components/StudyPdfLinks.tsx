import React from "react";
import { Alert, Linking, Text, TouchableOpacity, View } from "react-native";
import { API_BASE_URL } from "../config/api";
import type { StudyMaterial } from "../services/examService";

export default function StudyPdfLinks({ materials }: { materials: StudyMaterial[] }) {
  if (!materials.length) return null;
  return <View style={{ gap: 9, marginVertical: 10 }}>
    {materials.map((material) => <TouchableOpacity
      key={material._id}
      activeOpacity={0.78}
      onPress={() => void Linking.openURL(`${API_BASE_URL}${material.url}`).catch(() => Alert.alert("Unable to open PDF", "Please try again or check your internet connection."))}
      style={{ minHeight: 58, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: "#DCE6F0", borderRadius: 12, backgroundColor: "#FFFFFF" }}
    >
      <View style={{ width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#FFF0ED" }}><Text style={{ fontSize: 19 }}>📄</Text></View>
      <View style={{ flex: 1 }}><Text numberOfLines={2} style={{ color: "#1E293B", fontSize: 14, fontWeight: "700" }}>{material.title}</Text><Text style={{ marginTop: 3, color: "#718096", fontSize: 11 }}>PDF · {(material.size / (1024 * 1024)).toFixed(1)} MB</Text></View>
      <Text style={{ color: "#078EAE", fontSize: 20, fontWeight: "700" }}>↗</Text>
    </TouchableOpacity>)}
  </View>;
}
