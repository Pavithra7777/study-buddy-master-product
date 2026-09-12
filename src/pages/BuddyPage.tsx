import { useState, useEffect, useRef } from "react";
import { Send, Sparkles, Mic, MicOff, MessageCircle } from "lucide-react";
import { ai, stripThinking } from "@doable/ai";
import { createDoableClient } from "@doable/sdk";

interface MessageType {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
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
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const doable = createDoableClient();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage: MessageType = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsTyping(true);

    try {
      const conversationHistory = [
        { role: "system", content: BUDDY_SYSTEM_PROMPT },
        ...messages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
        { role: "user", content: input.trim() },
      ];

      let fullResponse = "";

      for await (const token of ai.chat(conversationHistory)) {
        fullResponse += token;
        const { visible } = stripThinking(fullResponse);
        setMessages((prev) => {
          const lastMsg = prev[prev.length - 1];
          if (lastMsg?.role === "user") {
            return [...prev, { id: "temp", role: "assistant", content: visible, created_at: new Date().toISOString() }];
          } else {
            return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: visible } : m);
          }
        });
      }
    } catch (error) {
      console.error("Failed to send message:", error);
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
        setInput((prev) => prev + text);
      }
    } catch (error) {
      console.error("Voice input failed:", error);
    }
    setIsRecording(false);
  };

  return (
    <div className="h-full flex flex-col bg-gradient-to-b from-purple-50 to-white">
      {/* Header */}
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

      {/* Chat Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-100 to-indigo-100 rounded-full flex items-center justify-center mb-6 shadow-lg">
              <Sparkles className="w-10 h-10 text-purple-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-3">Hey there! 👋</h2>
            <p className="text-gray-600 max-w-md mb-8 leading-relaxed">
              I'm Buddy, your friendly study companion. Ask me anything — academic topics, 
              study help, emotional support, or just someone to talk to. I'm here for you!
            </p>
            <div className="flex flex-wrap justify-center gap-3 max-w-lg">
              <span className="px-4 py-2 bg-white rounded-full text-sm text-gray-700 shadow-sm border border-gray-100">
                📚 Explain any topic
              </span>
              <span className="px-4 py-2 bg-white rounded-full text-sm text-gray-700 shadow-sm border border-gray-100">
                💪 Motivate me
              </span>
              <span className="px-4 py-2 bg-white rounded-full text-sm text-gray-700 shadow-sm border border-gray-100">
                🧠 Quiz me
              </span>
              <span className="px-4 py-2 bg-white rounded-full text-sm text-gray-700 shadow-sm border border-gray-100">
                😔 Need to talk
              </span>
              <span className="px-4 py-2 bg-white rounded-full text-sm text-gray-700 shadow-sm border border-gray-100">
                ⚡ Quick answer
              </span>
              <span className="px-4 py-2 bg-white rounded-full text-sm text-gray-700 shadow-sm border border-gray-100">
                🌟 Life advice
              </span>
            </div>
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
              <div
                className={`max-w-xl px-5 py-3.5 rounded-2xl shadow-sm ${
                  message.role === "user"
                    ? "bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-purple-200"
                    : "bg-white text-gray-900 border border-gray-100"
                }`}
              >
                <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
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

      {/* Input Area */}
      <div className="border-t bg-white/80 backdrop-blur-sm p-4">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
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
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
            placeholder="Ask me anything... I'm here to help! 💬"
            className="flex-1 px-5 py-3 bg-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 focus:bg-white transition-all"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isTyping}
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
