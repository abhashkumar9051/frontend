import React, { useEffect, useState } from "react";
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

type Props = { visible: boolean; onApply: (code: string) => void; onSkip: () => void };

export default function CouponCodeModal({ visible, onApply, onSkip }: Props) {
  const [code, setCode] = useState("");
  useEffect(() => { if (visible) setCode(""); }, [visible]);
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onSkip}>
    <View style={styles.backdrop}><View style={styles.card}>
      <Text style={styles.title}>Apply a coupon</Text>
      <Text style={styles.caption}>Enter a coupon code to get a discount on this exam package.</Text>
      <TextInput autoCapitalize="characters" autoCorrect={false} value={code} onChangeText={setCode} placeholder="Coupon code" placeholderTextColor="#94A3B8" style={styles.input} />
      <TouchableOpacity style={styles.apply} onPress={() => onApply(code.trim().toUpperCase())}><Text style={styles.applyText}>Apply &amp; continue</Text></TouchableOpacity>
      <TouchableOpacity style={styles.skip} onPress={onSkip}><Text style={styles.skipText}>Continue without coupon</Text></TouchableOpacity>
    </View></View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10, 20, 38, .55)", justifyContent: "center", alignItems: "center", padding: 22 },
  card: { width: "100%", maxWidth: 420, borderRadius: 22, padding: 22, backgroundColor: "#FFFFFF" },
  title: { color: "#17243A", fontSize: 20, fontWeight: "800" },
  caption: { marginTop: 7, marginBottom: 17, color: "#64748B", fontSize: 13, lineHeight: 19 },
  input: { height: 50, borderWidth: 1, borderColor: "#D7E1EC", borderRadius: 12, paddingHorizontal: 14, color: "#17243A", fontSize: 15, fontWeight: "700", letterSpacing: 1 },
  apply: { height: 48, marginTop: 14, borderRadius: 12, backgroundColor: "#0D94AA", alignItems: "center", justifyContent: "center" },
  applyText: { color: "#FFFFFF", fontSize: 14, fontWeight: "800" },
  skip: { paddingVertical: 13, alignItems: "center" },
  skipText: { color: "#53657A", fontSize: 13, fontWeight: "700" },
});
