import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Headphones, Play, Pause, ExternalLink, Loader2 } from "lucide-react";

interface BayanRecording {
  id: string;
  title: string;
  speaker_name: string | null;
  recording_type: string;
  audio_url: string;
  duration_minutes: number | null;
  recording_date: string | null;
}

const typeLabels: Record<string, string> = {
  ijtema: "ইজতিমা",
  jor: "জোড়",
  taleem: "তালীম",
  other: "অন্যান্য"
};

export function BayanAudioSection() {
  const [recordings, setRecordings] = useState<BayanRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetchRecordings();
  }, []);

  const fetchRecordings = async () => {
    try {
      const { data, error } = await supabase
        .from("bayan_recordings")
        .select("*")
        .order("recording_date", { ascending: false })
        .limit(6);

      if (error) throw error;
      setRecordings(data || []);
    } catch (error) {
      console.error("Error fetching recordings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePlay = (recording: BayanRecording) => {
    if (playingId === recording.id) {
      audioRef.current?.pause();
      setPlayingId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      
      // Check if it's a YouTube link
      if (recording.audio_url.includes("youtube.com") || recording.audio_url.includes("youtu.be")) {
        window.open(recording.audio_url, "_blank");
        return;
      }
      
      audioRef.current = new Audio(recording.audio_url);
      audioRef.current.play();
      audioRef.current.onended = () => setPlayingId(null);
      setPlayingId(recording.id);
    }
  };

  const isYouTubeLink = (url: string) => {
    return url.includes("youtube.com") || url.includes("youtu.be");
  };

  if (loading) {
    return (
      <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Headphones className="h-5 w-5 text-purple-600" />
            ইজতিমা ও জোড়ের বয়ান
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-purple-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Headphones className="h-5 w-5 text-purple-600" />
          ইজতিমা ও জোড়ের বয়ান
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {recordings.length === 0 ? (
          <p className="text-muted-foreground text-sm text-center py-4">
            কোন বয়ান রেকর্ডিং নেই
          </p>
        ) : (
          recordings.map((recording) => (
            <div 
              key={recording.id} 
              className="flex items-center justify-between p-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="text-xs shrink-0">
                    {typeLabels[recording.recording_type] || recording.recording_type}
                  </Badge>
                  {recording.duration_minutes && (
                    <span className="text-xs text-muted-foreground">
                      {recording.duration_minutes} মিনিট
                    </span>
                  )}
                </div>
                <p className="font-medium text-sm truncate">{recording.title}</p>
                {recording.speaker_name && (
                  <p className="text-xs text-muted-foreground truncate">
                    বক্তা: {recording.speaker_name}
                  </p>
                )}
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="shrink-0 ml-2"
                onClick={() => handlePlay(recording)}
              >
                {isYouTubeLink(recording.audio_url) ? (
                  <ExternalLink className="h-4 w-4 text-purple-600" />
                ) : playingId === recording.id ? (
                  <Pause className="h-4 w-4 text-purple-600" />
                ) : (
                  <Play className="h-4 w-4 text-purple-600" />
                )}
              </Button>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
