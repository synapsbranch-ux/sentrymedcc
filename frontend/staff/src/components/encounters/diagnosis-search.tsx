import { useState, useCallback } from "react";
import { Search, Plus, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { searchDiagnoses } from "@/services/encounters";
import { debounce } from "lodash";

interface DiagnosisSearchProps {
    selected: string[]; // Codes
    onChange?: (selected: string[]) => void;
}

interface DiagnosisResult {
    code: string;
    description?: string;
    name?: string;
}

export function DiagnosisSearch({ selected, onChange }: DiagnosisSearchProps) {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<DiagnosisResult[]>([]);
    const [loading, setLoading] = useState(false);

    const debouncedSearch = useCallback(
        debounce(async (q: string) => {
            if (!q || q.length < 2) {
                setResults([]);
                return;
            }
            try {
                setLoading(true);
                const data = await searchDiagnoses(q);
                setResults(Array.isArray(data) ? data : []);
            } catch (error) {
                console.error("Search diagnosis failed", error);
            } finally {
                setLoading(false);
            }
        }, 300),
        []
    );

    const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setQuery(val);
        debouncedSearch(val);
    };

    const addDiagnosis = (code: string) => {
        if (!selected.includes(code)) {
            const updated = [...selected, code];
            onChange?.(updated);
        }
        setQuery("");
        setResults([]);
    };

    const removeDiagnosis = (code: string) => {
        const updated = selected.filter(s => s !== code);
        onChange?.(updated);
    };

    return (
        <div className="space-y-6">
            <div className="relative">
                <Search className="absolute left-4 top-4 h-5 w-5 text-slate-400" />
                <Input
                    placeholder="Saisissez un code ICD-10 ou un libellé de pathologie..."
                    className="pl-12 h-14 rounded-2xl border-slate-100 shadow-inner bg-slate-50/50 font-bold focus:border-primary"
                    value={query}
                    onChange={handleSearch}
                />
                {loading && <Loader2 className="absolute right-4 top-4 h-5 w-5 animate-spin text-slate-400" />}

                {query && results.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-3 bg-white border border-slate-100 rounded-3xl shadow-2xl z-50 overflow-hidden">
                        <ScrollArea className="max-h-[300px]">
                            {results.map((res) => (
                                <div
                                    key={res.code}
                                    className="flex items-center justify-between p-5 hover:bg-slate-50 cursor-pointer transition-all border-b border-slate-50 last:border-0"
                                    onClick={() => addDiagnosis(res.code)}
                                >
                                    <div className="flex flex-col">
                                        <span className="font-black text-slate-900">{res.code}</span>
                                        <span className="text-xs text-slate-500 font-bold">{res.description || res.name}</span>
                                    </div>
                                    <div className="bg-primary/10 p-2 rounded-xl">
                                        <Plus className="h-4 w-4 text-primary" />
                                    </div>
                                </div>
                            ))}
                        </ScrollArea>
                    </div>
                )}
            </div>

            <div className="flex flex-wrap gap-3 min-h-[60px] p-6 bg-white border-2 border-dashed border-slate-100 rounded-[2rem]">
                {selected.length === 0 && (
                    <span className="text-sm text-slate-400 font-bold italic w-full text-center py-2">Aucun diagnostic sélectionné pour cette session</span>
                )}
                {selected.map((code) => {
                    return (
                        <Badge key={code} className="pl-4 pr-2 py-2 flex items-center gap-3 bg-amber-50 text-amber-700 border-2 border-amber-100 rounded-xl hover:bg-amber-100 transition-colors">
                            <span className="font-black">{code}</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 rounded-lg hover:bg-amber-200 text-amber-700 p-0"
                                onClick={() => removeDiagnosis(code)}
                            >
                                <X className="h-4 w-4" />
                            </Button>
                        </Badge>
                    );
                })}
            </div>
        </div>
    );
}
