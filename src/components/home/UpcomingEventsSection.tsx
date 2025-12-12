import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Calendar, MapPin, Clock, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { bn } from "date-fns/locale";

interface UpcomingEvent {
  id: string;
  event_type: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  location: string | null;
  is_global: boolean;
}

const eventTypeLabels: Record<string, { label: string; color: string }> = {
  mashwara: { label: "মাশওয়ারা", color: "bg-blue-100 text-blue-700" },
  jor: { label: "জোড়", color: "bg-green-100 text-green-700" },
  ijtema: { label: "ইজতিমা", color: "bg-purple-100 text-purple-700" },
  "3_days_jamaat": { label: "৩ দিন জামাত", color: "bg-orange-100 text-orange-700" },
  "40_days_jamaat": { label: "৪০ দিন জামাত", color: "bg-red-100 text-red-700" },
  masturah_talim: { label: "মাস্তুরাত তালীম", color: "bg-pink-100 text-pink-700" }
};

export function UpcomingEventsSection() {
  const [events, setEvents] = useState<UpcomingEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      const { data, error } = await supabase
        .from("upcoming_events")
        .select("*")
        .gte("event_date", today)
        .order("event_date", { ascending: true })
        .limit(8);

      if (error) throw error;
      setEvents(data || []);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatEventDate = (dateStr: string) => {
    try {
      return format(new Date(dateStr), "d MMMM, yyyy", { locale: bn });
    } catch {
      return dateStr;
    }
  };

  const formatEventTime = (timeStr: string) => {
    try {
      const [hours, minutes] = timeStr.split(':');
      const hour = parseInt(hours);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const hour12 = hour % 12 || 12;
      return `${hour12}:${minutes} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Calendar className="h-5 w-5 text-rose-600" />
            আগামী কার্যক্রম
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-rose-500" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/95 backdrop-blur shadow-lg border-0">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Calendar className="h-5 w-5 text-rose-600" />
          আগামী কার্যক্রম
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {events.length === 0 ? (
            <p className="text-muted-foreground text-sm text-center py-4">
              কোন আগামী কার্যক্রম নেই
            </p>
          ) : (
            events.map((event) => {
              const config = eventTypeLabels[event.event_type] || { 
                label: event.event_type, 
                color: "bg-gray-100 text-gray-700" 
              };
              
              return (
                <div 
                  key={event.id} 
                  className="p-3 bg-gradient-to-r from-rose-50 to-orange-50 rounded-lg"
                >
                  <div className="flex items-center justify-between mb-2">
                    <Badge className={`text-xs ${config.color}`}>
                      {config.label}
                    </Badge>
                    {event.is_global && (
                      <Badge variant="outline" className="text-xs">
                        সর্বত্র
                      </Badge>
                    )}
                  </div>
                  <p className="font-medium text-sm mb-1">{event.title}</p>
                  <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatEventDate(event.event_date)}
                    </span>
                    {event.event_time && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatEventTime(event.event_time)}
                      </span>
                    )}
                  </div>
                  {event.location && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                      <MapPin className="h-3 w-3" />
                      {event.location}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
