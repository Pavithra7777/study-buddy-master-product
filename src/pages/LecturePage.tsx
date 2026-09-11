import { useState, useRef, useEffect } from "react";
import { Mic, Square, Upload, FileAudio, Clock, CheckCircle, AlertCircle, Sparkles, Loader2 } from "lucide-react";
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
  const [selectedSubject, setSelectedSubject] = useState("");
  const [lectureTitle, setLectureTitle] = useState("");
  const [selectedLecture, setSelectedLecture] = useState<Lecture | null>(null);
  const [transcript, setTranscript] = useState("");
  const [knowledge, setKnowledge] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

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
        
        if (!selectedSubject || !lectureTitle.trim()) {
          alert("Please select a subject and enter a title first");
          return;
        }

        setIsProcessing(true);
        try {
          const lectureId = await createLecture("", selectedSubject, lectureTitle, url, recordingTime);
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
      const demoTranscript = `This is a sample transcript of the lecture. In this session, we'll cover important concepts related to ${lectureTitle}.\n\nKey points:\n1. Introduction to the topic\n2. Core concepts and fundamentals\n3. Practical applications\n4. Summary and review`;
      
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
            <h1 className="text-xl font-bold text-gray-900">Lecture Capture</h1>
            <p className="text-sm text-gray-500">Record and process lectures</p>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        <div className="w-96 border-r bg-gray-50 p-6">
          <div className="mb-6">
            <h2 className="text-sm font-medium text-gray-700 mb-3">Record New Lecture</h2>
            <div className="space-y-3">
              <select
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">Select subject...</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={lectureTitle}
                onChange={(e) => setLectureTitle(e.target.value)}
                placeholder="Lecture title..."
                className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                onClick={isRecording ? stopRecording : startRecording}
                disabled={isProcessing || (!isRecording && (!selectedSubject || !lectureTitle.trim()))}
                className={`w-full py-3 rounded-xl font-medium flex items-center justify-center gap-2 transition-colors ${
                  isRecording
                    ? "bg-red-500 text-white hover:bg-red-600"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
                } disabled:opacity-50`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-5 h-5" />
                    Stop Recording ({formatTime(recordingTime)})
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5" />
                    Start Recording
                  </>
                )}
              </button>
            </div>
          </div>

          <div>
            <h2 className="text-sm font-medium text-gray-700 mb-3">Recent Lectures</h2>
            <div className="space-y-2">
              {lectures.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No lectures yet</p>
              ) : (
                lectures.slice(0, 10).map((lecture) => {
                  const subject = subjects.find((s) => s.id === lecture.subject_id);
                  return (
                    <button
                      key={lecture.id}
                      onClick={() => selectLecture(lecture)}
                      className={`w-full p-3 rounded-xl text-left transition-colors ${
                        selectedLecture?.id === lecture.id
                          ? "bg-indigo-100"
                          : "bg-white hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 text-sm truncate">{lecture.title}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{subject?.name || "Unknown"}</p>
                        </div>
                        {getStatusIcon(lecture.status)}
                      </div>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatTime(lecture.duration_seconds)}
                        </span>
                        <span>{new Date(lecture.recorded_at).toLocaleDateString()}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {selectedLecture ? (
            <div className="max-w-3xl mx-auto">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900">{selectedLecture.title}</h2>
                <div className="flex items-center gap-4 mt-2 text-sm text-gray-500">
                  <span>{subjects.find((s) => s.id === selectedLecture.subject_id)?.name}</span>
                  <span>•</span>
                  <span>{formatTime(selectedLecture.duration_seconds)}</span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    {getStatusIcon(selectedLecture.status)}
                    {selectedLecture.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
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
                    Extracted Knowledge
                  </h3>
                  <p className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed">
                    {knowledge}
                  </p>
                </div>
              </div>

              {selectedLecture.audio_url && (
                <div className="mt-6 bg-white rounded-xl border p-4">
                  <h3 className="font-semibold text-gray-900 mb-3">Audio Recording</h3>
                  <audio src={selectedLecture.audio_url} controls className="w-full" />
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <FileAudio className="w-16 h-16 mx-auto mb-4 opacity-50" />
                <p className="text-lg font-medium">Select a lecture to view</p>
                <p className="text-sm">Or record a new one to get started</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
