import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { Mail, Lock, User, ArrowRight, Loader2, Home, Building, Shield, Phone, Check, ChevronsUpDown } from "lucide-react";
import { Link } from "react-router-dom";
import { z } from "zod";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
const authSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().optional(),
});

const phoneLoginSchema = z.object({
  phone: z.string().min(6, "Phone number must have at least 6 digits"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

interface Unit {
  id: string;
  name: string;
  level: string;
}

const Auth = () => {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [loginMethod, setLoginMethod] = useState<"email" | "phone">("email");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [selectedUnitId, setSelectedUnitId] = useState("");
  const [selectedRole, setSelectedRole] = useState<"mamur" | "shura" | "amir">("mamur");
  const [units, setUnits] = useState<Unit[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      navigate("/dashboard");
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!isLogin) {
      fetchUnits();
    }
  }, [isLogin]);

  const fetchUnits = async () => {
    setLoadingUnits(true);
    const { data, error } = await supabase
      .from("units")
      .select("id, name, level")
      .order("level", { ascending: true })
      .order("name", { ascending: true });
    
    if (data) {
      setUnits(data);
    }
    setLoadingUnits(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      if (isLogin) {
        let loginEmail = email;
        let loginPassword = password;

        // If using phone login (for Mamur)
        if (loginMethod === "phone") {
          phoneLoginSchema.parse({ phone, password });
          const phoneDigits = phone.replace(/\D/g, '');
          loginEmail = `mamur_${phoneDigits}@tabligh.local`;
          loginPassword = password;
        } else {
          authSchema.parse({ email, password });
        }

        const { error } = await supabase.auth.signInWithPassword({
          email: loginEmail,
          password: loginPassword,
        });

        if (error) {
          if (error.message.includes("Invalid login credentials")) {
            toast({ title: "Error", description: "Invalid credentials. Please check your phone number/email and password.", variant: "destructive" });
          } else {
            toast({ title: "Error", description: error.message, variant: "destructive" });
          }
          return;
        }

        toast({ title: "Welcome back!", description: "You have successfully signed in." });
        navigate("/dashboard");
      } else {
        if (!selectedUnitId) {
          toast({ title: "Error", description: "Please select a unit", variant: "destructive" });
          setIsLoading(false);
          return;
        }

        const redirectUrl = `${window.location.origin}/dashboard`;
        
        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectUrl,
            data: { full_name: fullName }
          }
        });

        if (error) {
          if (error.message.includes("already registered")) {
            toast({ title: "Error", description: "This email is already registered. Please sign in instead.", variant: "destructive" });
          } else {
            toast({ title: "Error", description: error.message, variant: "destructive" });
          }
          return;
        }

        // If signup successful, assign role to user
        if (signUpData.user) {
          // First update profile with assigned unit
          const { error: profileError } = await supabase
            .from("profiles")
            .update({ assigned_unit_id: selectedUnitId })
            .eq("user_id", signUpData.user.id);
          
          if (profileError) {
            console.error("Error updating profile:", profileError);
          }

          // If trying to sign up as Amir, check if unit already has one
          if (selectedRole === "amir") {
            const { data: existingAmir } = await supabase
              .from("user_roles")
              .select("id")
              .eq("unit_id", selectedUnitId)
              .eq("role", "amir")
              .maybeSingle();

            if (existingAmir) {
              toast({ 
                title: "Error", 
                description: "This unit already has an Amir. Please select a different role.",
                variant: "destructive" 
              });
              
              // Clean up the user if we couldn't assign a role
              await supabase.auth.admin.deleteUser(signUpData.user.id);
              setIsLoading(false);
              return;
            }
          }

          // Then assign role to user
          const { error: roleError } = await supabase
            .from("user_roles")
            .insert({
              user_id: signUpData.user.id,
              unit_id: selectedUnitId,
              role: selectedRole
            });
          
          if (roleError) {
            console.error("Error assigning role:", roleError);
            toast({ 
              title: "Warning", 
              description: "Account created but role assignment failed. Please contact admin.",
              variant: "destructive" 
            });
          }
        }

        toast({ title: "Account created!", description: "Welcome to TablighManager." });
        navigate("/dashboard");
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({ title: "Validation Error", description: error.errors[0].message, variant: "destructive" });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const levelOrder = ["global", "country", "division", "district", "upazila", "union", "village", "unit"];
  
  const getLevelLabel = (level: string) => {
    const labels: Record<string, string> = {
      global: "🌍 Global",
      country: "🏳️ Country",
      division: "📍 Division",
      district: "🏢 District",
      upazila: "🏘️ Upazila",
      union: "🏡 Union",
      village: "🏠 Village",
      unit: "🕌 Unit"
    };
    return labels[level] || level;
  };

  // Group units by hierarchy level
  const groupedUnits = useMemo(() => {
    const groups: Record<string, Unit[]> = {};
    levelOrder.forEach(level => {
      const levelUnits = units.filter(u => u.level === level);
      if (levelUnits.length > 0) {
        groups[level] = levelUnits;
      }
    });
    return groups;
  }, [units]);

  const selectedUnit = units.find(u => u.id === selectedUnitId);
  const [unitSearchOpen, setUnitSearchOpen] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back to Home */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <Home className="w-4 h-4" />
          Back to Home
        </Link>

        <div 
          className="card-white rounded-2xl p-8 animate-fade-up opacity-0" 
          style={{ animationDelay: "0ms", animationFillMode: "forwards" }}
        >
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto rounded-2xl btn-golden flex items-center justify-center mb-4">
              <span className="font-bold text-2xl">T</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              {isLogin ? "Welcome Back" : "Create Account"}
            </h1>
            <p className="text-muted-foreground mt-2">
              {isLogin 
                ? "Sign in to access your dashboard" 
                : "Join TablighManager today"}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="fullName"
                      type="text"
                      placeholder="Enter your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* Unit Selection with Search */}
                <div className="space-y-2">
                  <Label>Select Unit</Label>
                  <Popover open={unitSearchOpen} onOpenChange={setUnitSearchOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={unitSearchOpen}
                        className="w-full justify-between pl-10 relative"
                      >
                        <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        {loadingUnits ? (
                          <span className="text-muted-foreground">Loading units...</span>
                        ) : selectedUnit ? (
                          <span className="flex items-center gap-2 truncate">
                            <span className="text-xs text-muted-foreground">{getLevelLabel(selectedUnit.level)}</span>
                            <span>{selectedUnit.name}</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Search and select your unit...</span>
                        )}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 bg-background border z-50" align="start">
                      <Command>
                        <CommandInput placeholder="Search units..." />
                        <CommandList>
                          <CommandEmpty>No unit found.</CommandEmpty>
                          {Object.entries(groupedUnits).map(([level, levelUnits]) => (
                            <CommandGroup key={level} heading={getLevelLabel(level)}>
                              {levelUnits.map((unit) => (
                                <CommandItem
                                  key={unit.id}
                                  value={`${unit.name} ${level}`}
                                  onSelect={() => {
                                    setSelectedUnitId(unit.id);
                                    setUnitSearchOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      selectedUnitId === unit.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {unit.name}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          ))}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Role Selection */}
                <div className="space-y-2">
                  <Label htmlFor="role">Select Role</Label>
                  <div className="relative">
                    <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
                    <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as "mamur" | "shura" | "amir")}>
                      <SelectTrigger className="pl-10">
                        <SelectValue placeholder="Select your role" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mamur">
                          <span className="flex items-center gap-2">
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">Mamur</span>
                            <span>General Member</span>
                          </span>
                        </SelectItem>
                        <SelectItem value="shura">
                          <span className="flex items-center gap-2">
                            <span className="text-xs bg-amber-100 text-amber-700 px-2 py-0.5 rounded">Shura</span>
                            <span>Council Member</span>
                          </span>
                        </SelectItem>
                        <SelectItem value="amir">
                          <span className="flex items-center gap-2">
                            <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">Amir</span>
                            <span>Unit Leader</span>
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedRole === "amir" ? (
                      <span className="text-amber-600 font-medium">⚠️ Amir role requires approval and unit can only have ONE Amir.</span>
                    ) : (
                      <span>⚠️ Role assignment requires admin approval for Amir/Shura positions.</span>
                    )}
                  </p>
                </div>
              </>
            )}

            {/* Login Method Tabs */}
            {isLogin && (
              <Tabs value={loginMethod} onValueChange={(v) => setLoginMethod(v as "email" | "phone")} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="email" className="gap-2">
                    <Mail className="w-4 h-4" />
                    Email
                  </TabsTrigger>
                  <TabsTrigger value="phone" className="gap-2">
                    <Phone className="w-4 h-4" />
                    Phone (Mamur)
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="email" className="space-y-4 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="email"
                        type="email"
                        placeholder="Enter your email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="phone" className="space-y-4 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="Enter your phone number"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      📱 For Mamur accounts created by admin. Password is last 6 digits of phone.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            )}

            {/* Email for signup */}
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  placeholder={isLogin && loginMethod === "phone" ? "Last 6 digits of phone" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <Button 
              type="submit" 
              variant="golden" 
              className="w-full gap-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {isLogin ? "Sign In" : "Create Account"}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {isLogin 
                ? "Don't have an account? Sign up" 
                : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;