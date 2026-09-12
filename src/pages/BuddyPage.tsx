import { useState, useEffect, useRef } from "react";
import { Send, Sparkles, Mic, MicOff, Paperclip, X, Image, FileText } from "lucide-react";
import { ai, stripThinking } from "@doable/ai";
import { createDoableClient } from "@doable/sdk";
import { db } from "@doable/data";

interface Attachment {
  type: "image" | "file";
  name: string;
  url: string;
  size?: number;
}

interface MessageType {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
  attachments: Attachment[];
}

const BUDDY_SYSTEM_PROMPT = `You are a friendly, warm, and supportive AI study companion named Buddy. You are here to help students with ANYTHING they need — no topic is off-limits.

Your personality:
- Warm and friendly, like a helpful friend
- Patient and understanding, especially during stressful times
- Honest when you don't know something
- Encourage curiosity and learning
- Offer emotional support when students seem overwhelmed

You can help with:
- Academic topics (any subject, any level)
- Study strategies and time management
- Emotional support and encouragement
- Emergency questions and immediate help
- Career advice and life questions
- Casual conversation and brain breaks
- Anything else a student might need!

Always be supportive, never judgmental. If a student is struggling, offer encouragement. If they have an emergency, remind them to seek professional help while providing what information you can.`;

export default function BuddyPage() {
  const [messages, setMessages] = useState<MessageType[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const doable = createDoableClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadChatHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadChatHistory = async () => {
    try {
      const r = await db.query<MessageType>(
        "SELECT id, role, content, created_at, COALESCE(attachments, '[]') as attachments FROM buddy_messages ORDER BY created_at ASC LIMIT 100"
      );
      if (r.ok && r.rows) {
        const loadedMessages = r.rows.map(row => ({
          ...row,
          attachments: typeof row.attachments === 'string' ? JSON.parse(row.attachments) : row.attachments || []
        }));
        setMessages(loadedMessages);
      }
    } catch (error) {
      console.warn("Failed to load chat history:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveMessage = async (message: MessageType) => {
    try {
      await db.query(
        "INSERT INTO buddy_messages (role, content, attachments) VALUES ($1, $2, $3)",
        [message.role, message.content, JSON.stringify(message.attachments)]
      );
    } catch (error) {
      console.warn("Failed to save message:", error);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        const isImage = file.type.startsWith("image/");
        const newAttachment: Attachment = {
          type: isImage ? "image" : "file",
          name: file.name,
          url: base64,
          size: file.size,
        };
        setAttachments((prev) => [...prev, newAttachment]);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const sendMessage = async () => {
    if (!input.trim() && attachments.length === 0) return;

    const userMessage: MessageType = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim() || (attachments.length > 0 ? "Here are the files I wanted to share:" : ""),
      created_at: new Date().toISOString(),
      attachments: [...attachments],
    };

    setMessages((prev) => [...prev, userMessage]);
    await saveMessage(userMessage);
    setInput("");
    setAttachments([]);
    setIsTyping(true);

    try {
      let aiContent = input.trim();
      if (attachments.length > 0) {
        const imageAttachments = attachments.filter(a => a.type === "image");
        if (imageAttachments.length > 0) {
          aiContent += "\n\n[User has uploaded " + imageAttachments.length + " image(s)]";
        }
        const fileAttachments = attachments.filter(a => a.type === "file");
        if (fileAttachments.length > 0) {
          aiContent += "\n[User has uploaded " + fileAttachments.length + " file(s): " + fileAttachments.map(f => f.name).join(", ") + "]";
        }
      }

      const conversationHistory = [
        { role: "system" as const, content: BUDDY_SYSTEM_PROMPT },
        ...messages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
        { role: "user" as const, content: aiContent },
      ];

      let fullResponse = "";

      for await (const token of ai.chat(conversationHistory)) {
        fullResponse += token;
        const { visible } = stripThinking(fullResponse);
        setMessages((prev) => {
          const lastMsg = prev[prev.length - 1];
          if (lastMsg?.role === "user") {
            return [...prev, { id: "temp", role: "assistant", content: visible, created_at: new Date().toISOString(), attachments: [] }];
          } else {
            return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: visible } : m);
          }
        });
      }

      const assistantMessage: MessageType = {
        id: Date.now().toString() + "-assistant",
        role: "assistant",
        content: fullResponse,
        created_at: new Date().toISOString(),
        attachments: [],
      };
      await saveMessage(assistantMessage);
    } catch (error) {
      console.warn("Failed to send message:", error);
      setMessages((prev) => prev.slice(0, -1));
    }

    setIsTyping(false);
  };

  const handleVoiceInput = async () => {
    if (isRecording) {
      setIsRecording(false);
      return;
    }

    try {
      setIsRecording(true);
      const { text } = await doable.voice.listen();
      if (text) {
        setInput((prev) => prev + (prev ? " " : "") + text);
      }
    } catch (error) {
      console.warn("Voice input failed:", error);
    }
    setIsRecording(false);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <div className="h-full flex flex-col bg-gradient-to-b from-purple-50 to-white">
      <div className="px-6 py-5 border-b bg-white/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-200">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Buddy</h1>
            <p className="text-sm text-gray-500">Always here to help ✨</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center mb-6 shadow-lg">
              <Sparkles className="w-10 h-10 text-purple-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Hey there! 👋</h2>
            <p className="text-gray-600 max-w-md mb-4 leading-relaxed">
              I'm Buddy, your friendly study companion. Ask me anything — academic topics, 
              study help, emotional support, or just someone to talk to. I'm here for you!
            </p>
            <p className="text-sm text-gray-400">
              You can also attach images or files to your messages.
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {message.role === "assistant" && (
                <div className="w-9 h-9 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
              )}
              <div className="max-w-xl space-y-2">
                <div
                  className={`px-5 py-3.5 rounded-2xl shadow-sm ${
                    message.role === "user"
                      ? "bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-purple-200"
                      : "bg-white text-gray-900 border border-gray-100"
                  }`}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                </div>

                {message.attachments.length > 0 && (
                  <div className={`flex flex-wrap gap-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                    {message.attachments.map((attachment, idx) => (
                      <div
                        key={idx}
                        className={`rounded-xl overflow-hidden shadow-sm ${
                          message.role === "user" ? "bg-white/20" : "bg-gray-50 border border-gray-200"
                        }`}
                      >
                        {attachment.type === "image" ? (
                          <div className="relative">
                            <img
                              src={attachment.url}
                              alt={attachment.name}
                              className="max-w-48 max-h-48 object-cover"
                            />
                          </div>
                        ) : (
                          <div className={`flex items-center gap-2 px-3 py-2 ${message.role === "user" ? "text-white" : "text-gray-700"}`}>
                            <FileText className="w-4 h-4" />
                            <span className="text-sm max-w-32 truncate">{attachment.name}</span>
                            {attachment.size && (
                              <span className={`text-xs ${message.role === "user" ? "text-white/70" : "text-gray-400"}`}>
                                {formatFileSize(attachment.size)}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {message.role === "user" && (
                <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0 shadow-md">
                  <span className="text-white text-sm font-semibold">Me</span>
                </div>
              )}
            </div>
          ))
        )}

        {isTyping && (
          <div className="flex gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-md">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div className="bg-white px-5 py-3.5 rounded-2xl shadow-sm border border-gray-100">
              <div className="flex gap-1.5">
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-75" />
                <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-150" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {attachments.length > 0 && (
        <div className="border-t bg-white/80 backdrop-blur-sm px-4 py-3">
          <div className="max-w-3xl mx-auto flex flex-wrap gap-2">
            {attachments.map((attachment, idx) => (
              <div
                key={idx}
                className="relative flex items-center gap-2 bg-purple-50 border border-purple-200 rounded-xl px-3 py-2 pr-10"
              >
                {attachment.type === "image" ? (
                  <Image className="w-4 h-4 text-purple-600 flex-shrink-0" />
                ) : (
                  <FileText className="w-4 h-4 text-purple-600 flex-shrink-0" />
                )}
                <span className="text-sm text-purple-700 max-w-24 truncate">{attachment.name}</span>
                <button
                  onClick={() => removeAttachment(idx)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-1 hover:bg-purple-200 rounded-full transition-colors"
                >
                  <X className="w-3 h-3 text-purple-600" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="border-t bg-white/80 backdrop-blur-sm p-4">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.doc,.docx,.txt,.csv"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="p-3 rounded-xl bg-gray-100 text-gray-600 hover:bg-purple-100 hover:text-purple-600 transition-all duration-200"
          >
            <Paperclip className="w-5 h-5" />
          </button>

          <button
            onClick={handleVoiceInput}
            className={`p-3 rounded-xl transition-all duration-200 ${
              isRecording
                ? "bg-red-500 text-white shadow-lg shadow-red-200 animate-pulse"
                : "bg-gray-100 text-gray-600 hover:bg-purple-100 hover:text-purple-600"
            }`}
          >
            {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
            placeholder="Ask me anything... I'm here to help! 💬"
            className="flex-1 px-5 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all"
            autoFocus={messages.length === 0 && !isLoading}
          />

          <button
            onClick={sendMessage}
            disabled={(!input.trim() && attachments.length === 0) || isTyping}
            className="p-3 bg-gradient-to-br from-purple-600 to-indigo-600 text-white rounded-xl hover:shadow-lg hover:shadow-purple-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
        <p className="text-center text-xs text-gray-400 mt-3">
          Buddy is here for you — academic help, emotional support, or just a chat
        </p>
      </div>
    </div>
  );
}
