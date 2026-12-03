import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useReducedMotion } from "./HoverPressable";
import { colors, IconButton, radius, spacing, styles } from "./ui";

export function Sheet({
  visible,
  title,
  onClose,
  children,
  footer,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? "none" : "slide"}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: `${colors.text}66`,
          paddingTop: insets.top + spacing.xl,
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Đóng bảng"
          onPress={onClose}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: colors.card,
            borderTopLeftRadius: radius.modal,
            borderTopRightRadius: radius.modal,
            overflow: "hidden",
            maxHeight: "90%",
            width: "100%",
            maxWidth: 720,
            alignSelf: "center",
          }}
        >
          <View
            style={[
              styles.row,
              {
                justifyContent: "space-between",
                paddingHorizontal: spacing.lg,
                paddingVertical: spacing.md,
                borderBottomWidth: 1,
                borderColor: colors.border,
              },
            ]}
          >
            <Text accessibilityRole="header" style={[styles.heading, { flex: 1 }]}>{title}</Text>
            <IconButton label="Đóng" icon="close" onPress={onClose} />
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{
              padding: spacing.lg,
              paddingBottom: Math.max(spacing.xl, insets.bottom + spacing.lg),
              gap: spacing.lg,
            }}
          >
            {children}
          </ScrollView>
          {footer && (
            <View
              style={{
                padding: spacing.lg,
                paddingBottom: Math.max(spacing.lg, insets.bottom),
                backgroundColor: colors.card,
                borderTopWidth: 1,
                borderColor: colors.border,
              }}
            >
              {footer}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
