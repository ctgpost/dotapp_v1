import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { 
  Wallet, Plus, TrendingUp, TrendingDown, 
  Loader2, X, Check, Calendar, Trash2
} from "lucide-react";
import { format } from "date-fns";

interface Transaction {
  id: string;
  transaction_date: string;
  transaction_type: "income" | "expense";
  category: string;
  amount: number;
  description: string | null;
  created_at: string;
}

interface BaytulMalSectionProps {
  unitId: string;
}

const CATEGORIES = [
  "Masjid Utility",
  "Mehman Nusrat",
  "Ijtima Cost",
  "Dawah Materials",
  "Transport",
  "Maintenance",
  "Donation Received",
  "Member Contribution",
  "Other"
];

export function BaytulMalSection({ unitId }: BaytulMalSectionProps) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    transaction_date: format(new Date(), "yyyy-MM-dd"),
    transaction_type: "income" as "income" | "expense",
    category: "",
    amount: "",
    description: ""
  });

  useEffect(() => {
    fetchTransactions();
  }, [unitId]);

  const fetchTransactions = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from("baytul_mal")
      .select("*")
      .eq("unit_id", unitId)
      .order("transaction_date", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Error fetching transactions:", error);
    } else if (data) {
      setTransactions(data.map(t => ({
        ...t,
        transaction_type: t.transaction_type as "income" | "expense"
      })));
    }
    setIsLoading(false);
  };

  const calculateBalance = () => {
    return transactions.reduce((acc, t) => {
      return t.transaction_type === "income" 
        ? acc + Number(t.amount) 
        : acc - Number(t.amount);
    }, 0);
  };

  const handleSubmit = async () => {
    if (!formData.category || !formData.amount) {
      toast.error("Please fill in required fields");
      return;
    }

    setIsSubmitting(true);
    const { error } = await supabase.from("baytul_mal").insert({
      unit_id: unitId,
      transaction_date: formData.transaction_date,
      transaction_type: formData.transaction_type,
      category: formData.category,
      amount: parseFloat(formData.amount),
      description: formData.description || null,
      created_by: user?.id
    });

    if (error) {
      toast.error("Failed to add transaction");
      console.error(error);
    } else {
      toast.success("Transaction added");
      setFormData({
        transaction_date: format(new Date(), "yyyy-MM-dd"),
        transaction_type: "income",
        category: "",
        amount: "",
        description: ""
      });
      setShowForm(false);
      fetchTransactions();
    }
    setIsSubmitting(false);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("baytul_mal").delete().eq("id", id);
    if (error) {
      toast.error("Failed to delete transaction");
    } else {
      toast.success("Transaction deleted");
      setTransactions(prev => prev.filter(t => t.id !== id));
    }
  };

  const balance = calculateBalance();

  return (
    <Card className="card-white">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center gap-2">
            <Wallet className="w-5 h-5 text-amber-500" />
            Baytul Mal (Unit Finance)
          </CardTitle>
          <Button
            variant="golden"
            size="sm"
            onClick={() => setShowForm(true)}
            className="gap-1"
          >
            <Plus className="w-4 h-4" />
            Add
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Balance Card */}
        <div className={`p-4 rounded-xl ${balance >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
          <p className="text-sm text-muted-foreground mb-1">Total Available Balance</p>
          <p className={`text-2xl font-bold ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            ৳ {balance.toLocaleString()}
          </p>
        </div>

        {/* Add Transaction Form */}
        {showForm && (
          <div className="p-4 bg-secondary/50 rounded-lg space-y-3 animate-fade-up">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input
                  type="date"
                  value={formData.transaction_date}
                  onChange={(e) => setFormData(prev => ({ ...prev, transaction_date: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Type *</Label>
                <Select
                  value={formData.transaction_type}
                  onValueChange={(v: "income" | "expense") => setFormData(prev => ({ ...prev, transaction_type: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Income</SelectItem>
                    <SelectItem value="expense">Expense</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Category *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => setFormData(prev => ({ ...prev, category: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount (৳) *</Label>
                <Input
                  type="number"
                  placeholder="0"
                  value={formData.amount}
                  onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                placeholder="Optional notes..."
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                rows={2}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="golden" size="sm" onClick={handleSubmit} disabled={isSubmitting} className="gap-1">
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowForm(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}

        {/* Transactions List */}
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Wallet className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p>No transactions yet</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {transactions.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    t.transaction_type === "income" ? "bg-green-500/20" : "bg-red-500/20"
                  }`}>
                    {t.transaction_type === "income" ? (
                      <TrendingUp className="w-4 h-4 text-green-600" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-red-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{t.category}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(t.transaction_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`font-semibold ${
                    t.transaction_type === "income" ? "text-green-600" : "text-red-600"
                  }`}>
                    {t.transaction_type === "income" ? "+" : "-"}৳{Number(t.amount).toLocaleString()}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(t.id)}
                    className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-100"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}