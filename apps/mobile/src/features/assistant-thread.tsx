import "../services/assistant-platform";
import { ASSISTANT_MESSAGE_LIMIT, createAssistantConversation } from "@remarket/api-client/assistant";
import type { AssistantDrafts } from "@remarket/api-client/assistant";
import { fetch as expoFetch } from "expo/fetch";
import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, colors, layout, styles } from "../components/ui";
import { assistantHeaders } from "../services/assistant";
import { API_URL } from "../services/runtime";
import { AssistantFallbackLinks, AssistantResult } from "./assistant-results";

export function AssistantThread({ threadId, generation, drafts, onCompleted }: {
  threadId: string;
  generation: number;
  drafts: AssistantDrafts;
  onCompleted: () => void;
}) {
  const conversation = useMemo(() => createAssistantConversation({
    apiUrl: API_URL,
    threadId,
    getHeaders: () => assistantHeaders(generation),
    fetcher: Platform.OS === "web" ? undefined : expoFetch,
    drafts,
  }), [threadId, generation, drafts]);
  const { messages, draft, ready, busy, stoppable, stopping, notice, cancelled } =
    useSyncExternalStore(conversation.subscribe, conversation.getSnapshot, conversation.getSnapshot);
  const insets = useSafeAreaInsets();
  const list = useRef<FlatList<(typeof messages)[number]>>(null);
  const followLatest = useRef(true);

  useEffect(() => {
    void conversation.connect();
    return conversation.disconnect;
  }, [conversation]);

  async function send() {
    followLatest.current = true;
    if (await conversation.send()) onCompleted();
  }
  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={insets.top + layout.header}
    >
      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(message) => message.id}
        keyboardShouldPersistTaps="handled"
        onScroll={({ nativeEvent: { contentOffset, contentSize, layoutMeasurement } }) => {
          followLatest.current = contentSize.height - layoutMeasurement.height - contentOffset.y < 80;
        }}
        scrollEventThrottle={32}
        onContentSizeChange={() => {
          if (followLatest.current) list.current?.scrollToEnd({ animated: false });
        }}
        contentContainerStyle={chatStyles.list}
        renderItem={({ item }) => item.role === "tool" ? (
          <AssistantResult content={item.content} generation={generation} />
        ) : (
          <View style={[styles.card, chatStyles.bubble, item.role === "user" && chatStyles.userBubble]}>
            <Text style={styles.text}>{item.content}</Text>
          </View>
        )}
        ListEmptyComponent={ready && !busy ? (
          <View style={styles.card}>
            <Text style={styles.heading}>Bạn cần tìm gì?</Text>
            <Text style={styles.muted}>Tìm đồ cũ theo giá và khu vực, hỏi cách dùng ReMarket hoặc xem số liệu tài khoản của bạn.</Text>
            <Button
              title="Tìm iPhone 13 dưới 8 triệu ở TP.HCM"
              secondary
              onPress={() => conversation.setDraft("Tìm iPhone 13 dưới 8 triệu ở TP.HCM")}
            />
          </View>
        ) : undefined}
        ListFooterComponent={busy ? (
          <View style={styles.row} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.green} />
            <Text style={styles.muted}>{ready ? "Đang xử lý…" : "Đang mở cuộc trò chuyện…"}</Text>
          </View>
        ) : undefined}
      />
      <View style={[chatStyles.composer, { paddingBottom: Math.max(12, insets.bottom) }]}>
        {!!notice && (
          <View>
            <Text accessibilityRole="alert" style={cancelled ? styles.muted : styles.error}>{notice}</Text>
            {!cancelled && <AssistantFallbackLinks />}
            {!busy && <Button title="Tải lại cuộc trò chuyện" secondary compact onPress={() => void conversation.connect()} />}
          </View>
        )}
        <View style={chatStyles.inputRow}>
          <TextInput
            accessibilityLabel="Câu hỏi cho Trợ lý ReMarket"
            placeholder="Nhập câu hỏi…"
            placeholderTextColor={colors.muted}
            value={draft}
            onChangeText={conversation.setDraft}
            maxLength={ASSISTANT_MESSAGE_LIMIT}
            editable={ready && !busy}
            multiline
            style={[styles.input, chatStyles.input]}
          />
          {stoppable ? (
            <Button title="Dừng" icon="stop-outline" loading={stopping} secondary compact onPress={() => void conversation.stop()} />
          ) : (
            <Button title="Gửi" icon="send-outline" disabled={busy || !ready || !draft.trim()} compact onPress={() => void send()} />
          )}
        </View>
        <Text style={styles.meta}>Đừng nhập email, số điện thoại hoặc địa chỉ chi tiết.</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const chatStyles = StyleSheet.create({
  list: { padding: 16, gap: 10, width: "100%", maxWidth: 760, alignSelf: "center" },
  bubble: { alignSelf: "flex-start", maxWidth: "92%", padding: 12 },
  userBubble: { alignSelf: "flex-end", backgroundColor: colors.soft },
  composer: { padding: 12, gap: 8, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: { flex: 1, minWidth: 0, minHeight: 48, maxHeight: 120, textAlignVertical: "top" },
});
