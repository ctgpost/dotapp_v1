import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { 
  ClipboardList, Headphones, Globe, Calendar, BarChart3, 
  Plus, Trash2, Edit, Loader2, MapPin, Users
} from "lucide-react";

export function HomeContentManagement() {
  const { user, roles } = useAuth();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("takaza");

  // Takaza Form
  const [takazaForm, setTakazaForm] = useState({
    title: "",
    description: "",
    target_count: "",
    takaza_type: "gasht"
  });

  // Bayan Form
  const [bayanForm, setBayanForm] = useState({
    title: "",
    speaker_name: "",
    recording_type: "ijtema",
    audio_url: "",
    duration_minutes: "",
    recording_date: "",
    is_global: true
  });

  // Current Jamaat Form
  const [jamaatForm, setJamaatForm] = useState({
    jamaat_type: "3_days",
    destination_country: "",
    destination_district: "",
    destination_location: "",
    sathi_count: "",
    jimmadar_name: "",
    start_date: "",
    expected_return_date: ""
  });

  // Global Stats Form
  const [statsForm, setStatsForm] = useState({
    category: "sathi_3days",
    count: ""
  });

  // Upcoming Event Form
  const [eventForm, setEventForm] = useState({
    event_type: "mashwara",
    title: "",
    description: "",
    event_date: "",
    event_time: "",
    location: "",
    is_global: true
  });

  const unitId = roles[0]?.unit_id;

  const handleAddTakaza = async () => {
    if (!unitId || !takazaForm.title) return;
    setLoading(true);
    try {
      const { error } = await supabase.from("takaza_list").insert({
        unit_id: unitId,
        title: takazaForm.title,
        description: takazaForm.description || null,
        target_count: parseInt(takazaForm.target_count) || 0,
        takaza_type: takazaForm.takaza_type,
        created_by: user?.id
      });
      if (error) throw error;
      toast.success("তাকাজা যুক্ত হয়েছে");
      setTakazaForm({ title: "", description: "", target_count: "", takaza_type: "gasht" });
    } catch (error) {
      console.error(error);
      toast.error("সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  const handleAddBayan = async () => {
    if (!bayanForm.title || !bayanForm.audio_url) return;
    setLoading(true);
    try {
      const { error } = await supabase.from("bayan_recordings").insert({
        unit_id: bayanForm.is_global ? null : unitId,
        title: bayanForm.title,
        speaker_name: bayanForm.speaker_name || null,
        recording_type: bayanForm.recording_type,
        audio_url: bayanForm.audio_url,
        duration_minutes: parseInt(bayanForm.duration_minutes) || null,
        recording_date: bayanForm.recording_date || null,
        is_global: bayanForm.is_global,
        created_by: user?.id
      });
      if (error) throw error;
      toast.success("বয়ান যুক্ত হয়েছে");
      setBayanForm({ title: "", speaker_name: "", recording_type: "ijtema", audio_url: "", duration_minutes: "", recording_date: "", is_global: true });
    } catch (error) {
      console.error(error);
      toast.error("সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  const handleAddJamaat = async () => {
    if (!unitId || !jamaatForm.start_date) return;
    setLoading(true);
    try {
      const { error } = await supabase.from("current_jamaats").insert({
        unit_id: unitId,
        jamaat_type: jamaatForm.jamaat_type,
        destination_country: jamaatForm.destination_country || null,
        destination_district: jamaatForm.destination_district || null,
        destination_location: jamaatForm.destination_location || null,
        sathi_count: parseInt(jamaatForm.sathi_count) || 0,
        jimmadar_name: jamaatForm.jimmadar_name || null,
        start_date: jamaatForm.start_date,
        expected_return_date: jamaatForm.expected_return_date || null,
        created_by: user?.id
      });
      if (error) throw error;
      toast.success("জামাত যুক্ত হয়েছে");
      setJamaatForm({ jamaat_type: "3_days", destination_country: "", destination_district: "", destination_location: "", sathi_count: "", jimmadar_name: "", start_date: "", expected_return_date: "" });
    } catch (error) {
      console.error(error);
      toast.error("সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  const handleAddStats = async () => {
    if (!statsForm.count) return;
    setLoading(true);
    try {
      const { error } = await supabase.from("global_category_stats").insert({
        category: statsForm.category,
        region: "global",
        count: parseInt(statsForm.count) || 0,
        updated_by: user?.id
      });
      if (error) throw error;
      toast.success("পরিসংখ্যান যুক্ত হয়েছে");
      setStatsForm({ category: "sathi_3days", count: "" });
    } catch (error) {
      console.error(error);
      toast.error("সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  const handleAddEvent = async () => {
    if (!eventForm.title || !eventForm.event_date) return;
    setLoading(true);
    try {
      const { error } = await supabase.from("upcoming_events").insert({
        unit_id: eventForm.is_global ? null : unitId,
        event_type: eventForm.event_type,
        title: eventForm.title,
        description: eventForm.description || null,
        event_date: eventForm.event_date,
        event_time: eventForm.event_time || null,
        location: eventForm.location || null,
        is_global: eventForm.is_global,
        created_by: user?.id
      });
      if (error) throw error;
      toast.success("কার্যক্রম যুক্ত হয়েছে");
      setEventForm({ event_type: "mashwara", title: "", description: "", event_date: "", event_time: "", location: "", is_global: true });
    } catch (error) {
      console.error(error);
      toast.error("সমস্যা হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="bg-card/50 backdrop-blur border-border/50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-amber-600" />
          হোম কন্টেন্ট ম্যানেজমেন্ট
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-5 mb-4">
            <TabsTrigger value="takaza" className="text-xs">তাকাজা</TabsTrigger>
            <TabsTrigger value="bayan" className="text-xs">বয়ান</TabsTrigger>
            <TabsTrigger value="jamaat" className="text-xs">জামাত</TabsTrigger>
            <TabsTrigger value="stats" className="text-xs">পরিসংখ্যান</TabsTrigger>
            <TabsTrigger value="events" className="text-xs">কার্যক্রম</TabsTrigger>
          </TabsList>

          {/* Takaza Tab */}
          <TabsContent value="takaza" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">শিরোনাম</Label>
                <Input 
                  value={takazaForm.title}
                  onChange={(e) => setTakazaForm(prev => ({ ...prev, title: e.target.value }))}
                  className="h-9 text-sm"
                  placeholder="তাকাজার শিরোনাম"
                />
              </div>
              <div>
                <Label className="text-xs">লক্ষ্যমাত্রা</Label>
                <Input 
                  type="number"
                  value={takazaForm.target_count}
                  onChange={(e) => setTakazaForm(prev => ({ ...prev, target_count: e.target.value }))}
                  className="h-9 text-sm"
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">ধরন</Label>
              <Select value={takazaForm.takaza_type} onValueChange={(v) => setTakazaForm(prev => ({ ...prev, takaza_type: v }))}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="gasht">গাশত</SelectItem>
                  <SelectItem value="taleem">তালীম</SelectItem>
                  <SelectItem value="jamaat">জামাত</SelectItem>
                  <SelectItem value="other">অন্যান্য</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">বিবরণ (ঐচ্ছিক)</Label>
              <Textarea 
                value={takazaForm.description}
                onChange={(e) => setTakazaForm(prev => ({ ...prev, description: e.target.value }))}
                className="text-sm min-h-[60px]"
              />
            </div>
            <Button onClick={handleAddTakaza} disabled={loading} className="w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="h-4 w-4 mr-2" />}
              তাকাজা যুক্ত করুন
            </Button>
          </TabsContent>

          {/* Bayan Tab */}
          <TabsContent value="bayan" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">শিরোনাম</Label>
                <Input 
                  value={bayanForm.title}
                  onChange={(e) => setBayanForm(prev => ({ ...prev, title: e.target.value }))}
                  className="h-9 text-sm"
                  placeholder="বয়ানের শিরোনাম"
                />
              </div>
              <div>
                <Label className="text-xs">বক্তার নাম</Label>
                <Input 
                  value={bayanForm.speaker_name}
                  onChange={(e) => setBayanForm(prev => ({ ...prev, speaker_name: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">ধরন</Label>
                <Select value={bayanForm.recording_type} onValueChange={(v) => setBayanForm(prev => ({ ...prev, recording_type: v }))}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ijtema">ইজতিমা</SelectItem>
                    <SelectItem value="jor">জোড়</SelectItem>
                    <SelectItem value="taleem">তালীম</SelectItem>
                    <SelectItem value="other">অন্যান্য</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">সময়কাল (মিনিট)</Label>
                <Input 
                  type="number"
                  value={bayanForm.duration_minutes}
                  onChange={(e) => setBayanForm(prev => ({ ...prev, duration_minutes: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">অডিও/YouTube লিংক</Label>
              <Input 
                value={bayanForm.audio_url}
                onChange={(e) => setBayanForm(prev => ({ ...prev, audio_url: e.target.value }))}
                className="h-9 text-sm"
                placeholder="https://youtube.com/..."
              />
            </div>
            <Button onClick={handleAddBayan} disabled={loading} className="w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Headphones className="h-4 w-4 mr-2" />}
              বয়ান যুক্ত করুন
            </Button>
          </TabsContent>

          {/* Jamaat Tab */}
          <TabsContent value="jamaat" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">জামাতের ধরন</Label>
                <Select value={jamaatForm.jamaat_type} onValueChange={(v) => setJamaatForm(prev => ({ ...prev, jamaat_type: v }))}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="3_days">৩ দিন</SelectItem>
                    <SelectItem value="40_days">৪০ দিন</SelectItem>
                    <SelectItem value="4_months">৪ মাস</SelectItem>
                    <SelectItem value="year">১ বছর</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">সাথী সংখ্যা</Label>
                <Input 
                  type="number"
                  value={jamaatForm.sathi_count}
                  onChange={(e) => setJamaatForm(prev => ({ ...prev, sathi_count: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-xs">দেশ</Label>
                <Input 
                  value={jamaatForm.destination_country}
                  onChange={(e) => setJamaatForm(prev => ({ ...prev, destination_country: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">জেলা</Label>
                <Input 
                  value={jamaatForm.destination_district}
                  onChange={(e) => setJamaatForm(prev => ({ ...prev, destination_district: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">স্থান</Label>
                <Input 
                  value={jamaatForm.destination_location}
                  onChange={(e) => setJamaatForm(prev => ({ ...prev, destination_location: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">শুরুর তারিখ</Label>
                <Input 
                  type="date"
                  value={jamaatForm.start_date}
                  onChange={(e) => setJamaatForm(prev => ({ ...prev, start_date: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">জিম্মাদার</Label>
                <Input 
                  value={jamaatForm.jimmadar_name}
                  onChange={(e) => setJamaatForm(prev => ({ ...prev, jimmadar_name: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <Button onClick={handleAddJamaat} disabled={loading} className="w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Globe className="h-4 w-4 mr-2" />}
              জামাত যুক্ত করুন
            </Button>
          </TabsContent>

          {/* Stats Tab */}
          <TabsContent value="stats" className="space-y-3">
            <div>
              <Label className="text-xs">ক্যাটাগরি</Label>
              <Select value={statsForm.category} onValueChange={(v) => setStatsForm(prev => ({ ...prev, category: v }))}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sathi_3days">৩ দিনের সাথী</SelectItem>
                  <SelectItem value="sathi_40days">৪০ দিনের সাথী</SelectItem>
                  <SelectItem value="jimmadar">জিম্মাদার</SelectItem>
                  <SelectItem value="year_sathi">বছরের সাথী</SelectItem>
                  <SelectItem value="total_members">মোট সদস্য</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">সংখ্যা</Label>
              <Input 
                type="number"
                value={statsForm.count}
                onChange={(e) => setStatsForm(prev => ({ ...prev, count: e.target.value }))}
                className="h-9 text-sm"
                placeholder="0"
              />
            </div>
            <Button onClick={handleAddStats} disabled={loading} className="w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <BarChart3 className="h-4 w-4 mr-2" />}
              পরিসংখ্যান আপডেট করুন
            </Button>
          </TabsContent>

          {/* Events Tab */}
          <TabsContent value="events" className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">কার্যক্রমের ধরন</Label>
                <Select value={eventForm.event_type} onValueChange={(v) => setEventForm(prev => ({ ...prev, event_type: v }))}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="mashwara">মাশওয়ারা</SelectItem>
                    <SelectItem value="jor">জোড়</SelectItem>
                    <SelectItem value="ijtema">ইজতিমা</SelectItem>
                    <SelectItem value="3_days_jamaat">৩ দিন জামাত</SelectItem>
                    <SelectItem value="40_days_jamaat">৪০ দিন জামাত</SelectItem>
                    <SelectItem value="masturah_talim">মাস্তুরাত তালীম</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">শিরোনাম</Label>
                <Input 
                  value={eventForm.title}
                  onChange={(e) => setEventForm(prev => ({ ...prev, title: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">তারিখ</Label>
                <Input 
                  type="date"
                  value={eventForm.event_date}
                  onChange={(e) => setEventForm(prev => ({ ...prev, event_date: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">সময়</Label>
                <Input 
                  type="time"
                  value={eventForm.event_time}
                  onChange={(e) => setEventForm(prev => ({ ...prev, event_time: e.target.value }))}
                  className="h-9 text-sm"
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">স্থান</Label>
              <Input 
                value={eventForm.location}
                onChange={(e) => setEventForm(prev => ({ ...prev, location: e.target.value }))}
                className="h-9 text-sm"
                placeholder="কার্যক্রমের স্থান"
              />
            </div>
            <Button onClick={handleAddEvent} disabled={loading} className="w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Calendar className="h-4 w-4 mr-2" />}
              কার্যক্রম যুক্ত করুন
            </Button>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
