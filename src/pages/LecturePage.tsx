import { useState, useRef, useEffect } from "react";
import { Mic, Square, FileAudio, Clock, CheckCircle, AlertCircle, Sparkles, Loader2, Play, Pause } from "lucide-react";
import { getLectures, createLecture, updateLectureStatus, saveLectureTranscript, updateLectureAudio } from "../lib/db";
import { createDoableClient } from "@doable/sdk";

const doable = createDoableClient();

interface Lecture {
  id: string;
  user_id: string;
  title: string;
  status: string;
  duration_seconds: number | null;
  audio_url: string | null;
  recorded_at: string;
  created_at: string;
}

export default function LecturePage() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [currentLecture, setCurrentLecture] = useState<Lecture | null>(null);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    loadLectures();
  }, []);

  const loadLectures = async () => {
    try {
      const data = await getLectures();
      setLectures((data as unknown) as Lecture[]);
    } catch (error) {
      console.error("Failed to load lectures", error);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        await processAudio(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (error) {
      console.error("Failed to start recording", error);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const processAudio = async (audioBlob: Blob) => {
    const title = `Lecture ${new Date().toLocaleString()}`;
    setIsSaving(true);

    try {
      const lecture = await createLecture(title);
      if (!lecture) throw new Error("Failed to create lecture");
      const lectureId = (lecture as Record<string, unknown>).id as string;
      setCurrentLecture(lecture as unknown as Lecture);

      // Upload audio
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        await updateLectureAudio(lectureId, base64, recordingTime);
      };
      reader.readAsDataURL(audioBlob);

      // Transcribe with AI
      setIsTranscribing(true);
      const arrayBuffer = await audioBlob.arrayBuffer();
      
      try {
        const transcription = await doable.integrations.run("openai", "transcribe", { audio: arrayBuffer });
        
        if (transcription.success && (transcription.data as Record<string, unknown>)?.text) {
          const text = (transcription.data as Record<string, unknown>).text as string;
          setTranscript(text);
          await saveLectureTranscript(lectureId, text);
          await updateLectureStatus(lectureId, "completed", recordingTime);
          
          setCurrentLecture(prev => prev ? { ...prev, status: "completed" } : null);
        } else {
          await updateLectureStatus(lectureId, "pending");
          setCurrentLecture(prev => prev ? { ...prev, status: "pending" } : null);
        }
      } catch (transcribeError) {
        console.error("Transcription failed", transcribeError);
        await updateLectureStatus(lectureId, "pending");
      }
    } catch (error) {
      console.error("Failed to process audio", error);
    } finally {
      setIsSaving(false);
      setIsTranscribing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Lectures</h1>
            <p className="text-muted-foreground mt-1">Record and transcribe your lectures</p>
          </div>
          {isRecording && (
            <div className="flex items-center gap-2 bg-red-500/10 text-red-500 px-4 py-2 rounded-full">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="font-mono font-medium">{formatTime(recordingTime)}</span>
            </div>
          )}
        </div>

        <div className="bg-card rounded-xl p-6 mb-6">
          <div className="flex flex-col items-center">
            {isSaving ? (
              <div className="text-center py-12">
                <Loader2 className="w-12 h-12 mx-auto text-primary animate-spin mb-4" />
                <p className="text-lg font-medium">Processing your lecture...</p>
                <p className="text-muted-foreground mt-1">Uploading audio and transcribing</p>
              </div>
            ) : isTranscribing ? (
              <div className="text-center py-12">
                <Loader2 className="w-12 h-12 mx-auto text-primary animate-spin mb-4" />
                <p className="text-lg font-medium">Transcribing...</p>
                <p className="text-muted-foreground mt-1">This may take a moment</p>
              </div>
            ) : (
              <>
                <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-6 ${isRecording ? "bg-red-500 animate-pulse" : "bg-primary/10"}`}>
                  {isRecording ? (
                    <Square className="w-12 h-12 text-white" />
                  ) : (
                    <Mic className="w-12 h-12 text-primary" />
                  )}
                </div>
                <h2 className="text-xl font-semibold mb-2">
                  {isRecording ? "Recording..." : "Ready to Record"}
                </h2>
                <p className="text-muted-foreground mb-6 text-center max-w-md">
                  {isRecording 
                    ? "Click stop when you're done recording your lecture"
                    : "Click the microphone to start recording your lecture. Make sure you're in a quiet environment."}
                </p>
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`px-8 py-3 rounded-full font-medium text-lg transition-all ${
                    isRecording
                      ? "bg-red-500 hover:bg-red-600 text-white"
                      : "bg-primary hover:bg-primary/90 text-primary-foreground"
                  }`}
                >
                  {isRecording ? "Stop Recording" : "Start Recording"}
                </button>
              </>
            )}
          </div>
        </div>

        {transcript && (
          <div className="bg-card rounded-xl p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-primary" />
              <h3 className="font-semibold">Transcript</h3>
            </div>
            <p className="text-muted-foreground whitespace-pre-wrap">{transcript}</p>
          </div>
        )}

        <div>
          <h3 className="text-lg font-semibold mb-4">Past Lectures</h3>
          {lectures.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileAudio className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No lectures yet</p>
              <p className="text-sm">Record your first lecture above</p>
            </div>
          ) : (
            <div className="space-y-3">
              {lectures.map((lecture) => (
                <div key={lecture.id} className="bg-card rounded-lg p-4 flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    lecture.status === "completed" ? "bg-green-500/10" : 
                    lecture.status === "pending" ? "bg-yellow-500/10" : "bg-blue-500/10"
                  }`}>
                    {lecture.status === "completed" ? (
                      <CheckCircle className="w-6 h-6 text-green-500" />
                    ) : lecture.status === "pending" ? (
                      <AlertCircle className="w-6 h-6 text-yellow-500" />
                    ) : (
                      <FileAudio className="w-6 h-6 text-blue-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">{lecture.title}</h4>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {lecture.duration_seconds ? formatTime(lecture.duration_seconds) : "N/A"}
                      </span>
                      <span className="capitalize">{lecture.status}</span>
                    </div>
                  </div>
                  {lecture.audio_url && (
                    <button className="p-2 hover:bg-accent rounded-full">
                      <Play className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
