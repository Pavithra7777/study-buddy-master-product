import { useState, useRef, useEffect } from "react";
import { Mic, Square, FileAudio, Clock, CheckCircle, AlertCircle, Sparkles, Loader2, Play, Pause } from "lucide-react";
import { getLectures, createLecture, updateLectureStatus, getSubjects, getLectureTranscript, getLectureKnowledge, saveLectureTranscript, saveLectureKnowledge } from "../lib/db";
import { ai } from "@doable/ai";

interface Lecture {
  id: string;
  subject_id: string;
  title: string;
  audio_url: string;
  duration_seconds: number;
  status: "pending" | "processing" | "completed" | "failed";
  recorded_at: string;
}

interface Subject {
  id: string;
  name: string;
  color: string;
}

export default function LecturePage() {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedLecture, setSelectedLecture] = useState<Lecture | null>(null);
  const [transcript, setTranscript] = useState("");
  const [knowledge, setKnowledge] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [playingLectureId, setPlayingLectureId] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [lecturesData, subjectsData] = await Promise.all([
        getLectures(),
        getSubjects(),
      ]);
      setLectures(lecturesData);
      setSubjects(subjectsData);
    } catch (error) {
      console.error("Failed to load data:", error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        
        // Auto-generate title based on date/time - no subject required!
        const now = new Date();
        const autoTitle = `Lecture ${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

        setIsProcessing(true);
        try {
          const lectureId = await createLecture("", "", autoTitle, url, recordingTime);
          await processLecture(lectureId);
          loadData();
        } catch (error) {
          console.error("Failed to save lecture:", error);
        }
        setIsProcessing(false);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = window.setInterval(() => {
        setRecordingTime((t) => t + 1);
      }, 1000);
    } catch (error) {
      console.error("Failed to start recording:", error);
      alert("Please allow microphone access");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const processLecture = async (lectureId: string) => {
    await updateLectureStatus(lectureId, "processing");
    
    setIsGenerating(true);
    try {
      const demoTranscript = `This is a sample transcript of the lecture.\n\nKey points:\n1. Introduction to the topic\n2. Core concepts and fundamentals\n3. Practical applications\n4. Summary and review`;
      
      const demoKnowledge = `Key concepts covered:\n- Fundamental principles\n- Real-world applications\n- Common patterns\n- Best practices`;
      
      await saveLectureTranscript(lectureId, demoTranscript);
      await saveLectureKnowledge(lectureId, demoKnowledge);
      await updateLectureStatus(lectureId, "completed");
    } catch (error) {
      console.error("Failed to process lecture:", error);
      await updateLectureStatus(lectureId, "failed");
    }
    setIsGenerating(false);
  };

  const selectLecture = async (lecture: Lecture) => {
    setSelectedLecture(lecture);
    // Stop any playing audio
    if (audioRef.current) {
      audioRef.current.pause();
      setPlayingLectureId(null);
    }
    try {
      const [transcriptData, knowledgeData] = await Promise.all([
        getLectureTranscript(lecture.id),
        getLectureKnowledge(lecture.id),
      ]);
      setTranscript(transcriptData || "No transcript available");
      setKnowledge(knowledgeData || "No knowledge extracted");
    } catch (error) {
      console.error("Failed to load lecture details:", error);
    }
  };

  const toggleAudioPlayback = (lecture: Lecture) => {
    if (playingLectureId === lecture.id && audioRef.current) {
      if (audioRef.current.paused) {
        audioRef.current.play();
        setPlayingLectureId(lecture.id);
      } else {
        audioRef.current.pause();
        setPlayingLectureId(null);
      }
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      audioRef.current = new Audio(lecture.audio_url);
      audioRef.current.onended = () => setPlayingLectureId(null);
      audioRef.current.play();
      setPlayingLectureId(lecture.id);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getStatusIcon = (status: Lecture["status"]) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "failed":
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case "processing":
        return <Loader2 className="w-4 h-4 text-yellow-500 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  return (
    <div className="h-full flex flex-col">
      <header className="border-b bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
            <FileAudio className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Lecture Notes</h1>
            <p className="text-sm text-gray-500">Just record — subject comes later</p>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Recording Panel - Always ready */}
        <div className="w-80 border-r bg-gradient-to-b from-indigo-50 to-white p-6 flex flex-col">
          {/* Big Record Button */}
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="text-center mb-8">
              <div className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
                isRecording 
                  ? "bg-red-500 shadow-lg shadow-red-500/50 animate-pulse" 
                  : "bg-indigo-600 hover:bg-indigo-700 cursor-pointer shadow-lg shadow-indigo-500/30"
              }`}>
                {isRecording ? (
                  <Square className="w-12 h-12 text-white" />
                ) : (
                  <Mic className="w-12 h-12 text-white" />
                )}
              </div>
            </div>
            
            {isRecording ? (
              <div className="text-center">
                <p className="text-red-500 font-semibold text-lg animate-pulse">Recording...</p>
                <p className="text-3xl font-bold text-gray-900 mt-2 font-mono">{formatTime(recordingTime)}</p>
                <p className="text-sm text-gray-500 mt-2">Tap square to stop</p>
              </div>
            ) : isProcessing ? (
              <div className="text-center">
                <Loader2 className="w-10 h-10 mx-auto text-indigo-500 animate-spin" />
                <p className="text-gray-600 mt-3">Processing your lecture...</p>
              </div>
            ) : (
              <div className="text-center">
                <p className="text-gray-600 font-medium">Ready to record</p>
                <p className="text-sm text-gray-400 mt-1">Just hit the mic — no setup needed</p>
              </div>
            )}
            
            <button
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              className={`mt-8 px-8 py-3 rounded-xl font-semibold text-lg transition-all ${
                isRecording
                  ? "bg-red-500 text-white hover:bg-red-600"
                  : "bg-indigo-600 text-white hover:bg-indigo-700"
              } disabled:opacity-50`}
            >
              {isRecording ? "Stop Recording" : "Start Recording"}
            </button>
          </div>

          {/* Quick Stats */}
          <div className="border-t pt-4 mt-4">
            <div className="flex justify-around text-center">
              <div>
                <p className="text-2xl font-bold text-indigo-600">{lectures.length}</p>
                <p className="text-xs text-gray-500">Total Lectures</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600">
                  {lectures.filter(l => l.status === "completed").length}
                </p>
                <p className="text-xs text-gray-500">Processed</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lecture List */}
        <div className="w-80 border-r bg-gray-50/50 overflow-y-auto">
          <div className="p-4">
            <h2 className="text-sm font-medium text-gray-700 mb-3">All Lectures</h2>
            <div className="space-y-2">
              {lectures.length === 0 ? (
                <div className="text-center py-8">
                  <FileAudio className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                  <p className="text-sm text-gray-500">No lectures yet</p>
                  <p className="text-xs text-gray-400">Hit record to get started</p>
                </div>
              ) : (
                lectures.map((lecture) => (
                  <button
                    key={lecture.id}
                    onClick={() => selectLecture(lecture)}
                    className={`w-full p-3 rounded-xl text-left transition-all ${
                      selectedLecture?.id === lecture.id
                        ? "bg-indigo-100 ring-2 ring-indigo-500"
                        : "bg-white hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 text-sm truncate">{lecture.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {subjects.find((s) => s.id === lecture.subject_id)?.name || "No subject"}
                        </p>
                      </div>
                      {getStatusIcon(lecture.status)}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTime(lecture.duration_seconds)}
                        </span>
                      </div>
                      {lecture.audio_url && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleAudioPlayback(lecture);
                          }}
                          className={`p-1.5 rounded-full transition-colors ${
                            playingLectureId === lecture.id
                              ? "bg-indigo-500 text-white"
                              : "bg-gray-100 text-gray-600 hover:bg-indigo-100"
                          }`}
                        >
                          {playingLectureId === lecture.id ? (
                            <Pause className="w-3.5 h-3.5" />
                          ) : (
                            <Play className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Detail View */}
        <div className="flex-1 overflow-y-auto bg-gray-50/30">
          {selectedLecture ? (
            <div className="max-w-3xl mx-auto p-6">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">{selectedLecture.title}</h2>
                <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                  <span>{subjects.find((s) => s.id === selectedLecture.subject_id)?.name || "No subject assigned"}</span>
                  <span>•</span>
                  <span>{formatTime(selectedLecture.duration_seconds)}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    {getStatusIcon(selectedLecture.status)}
                    {selectedLecture.status}
                  </span>
                </div>
              </div>

              {/* Audio Player */}
              {selectedLecture.audio_url && (
                <div className="bg-white rounded-xl border p-4 mb-6">
                  <h3 className="font-semibold text-gray-900 mb-3">Recording</h3>
                  <audio src={selectedLecture.audio_url} controls className="w-full" />
                </div>
              )}

              {/* Transcript & Knowledge */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border p-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <FileAudio className="w-4 h-4 text-indigo-500" />
                    Transcript
                  </h3>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">
                    {transcript}
                  </p>
                </div>

                <div className="bg-white rounded-xl border p-4">
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-500" />
                    Key Takeaways
                  </h3>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">
                    {knowledge}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <FileAudio className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Select a lecture to view</p>
                <p className="text-sm">Or just hit record to start</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
