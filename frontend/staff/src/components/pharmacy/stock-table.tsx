import { useState, useEffect } from "react";
import {
    Search,
    ArrowUpRight,
    ArrowDownRight,
    History,
    MoreVertical,
    Plus,
    Loader2
} from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { getInventory } from "@/services/inventory";
import { toast } from "sonner";

export function StockTable() {
    const [search, setSearch] = useState("");
    const [items, setItems] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchInventory();
    }, []);

    const fetchInventory = async () => {
        setIsLoading(true);
        try {
            const data = await getInventory();
            setItems(data);
        } catch (err) {
            toast.error("Échec du chargement de l'inventaire.");
        } finally {
            setIsLoading(false);
        }
    };

    const filteredItems = items.filter(item =>
        (item.name || "").toLowerCase().includes(search.toLowerCase()) ||
        (item.category || "").toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                <div className="relative flex-1 w-full max-w-lg">
                    <Search className="absolute left-5 top-4 h-5 w-5 text-slate-400" />
                    <Input
                        placeholder="Rechercher par nom, catégorie ou SKU..."
                        className="pl-14 h-14 rounded-2xl border-slate-100 shadow-xl shadow-slate-100/50 bg-white font-bold focus:border-primary"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <Button className="h-14 bg-primary hover:bg-primary/90 text-white font-black rounded-2xl px-10 shadow-xl shadow-primary/20 transition-all hover:scale-[1.02] active:scale-95">
                    <Plus className="mr-3 h-5 w-5" />
                    AJOUTER UN PRODUIT
                </Button>
            </div>

            <div className="rounded-[2.5rem] border-none bg-white shadow-2xl shadow-slate-200/50 overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-50/50">
                        <TableRow className="border-slate-50 hover:bg-transparent">
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest px-8 h-16">Produit / SKU</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Catégorie</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Stock Actuel</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16 text-center">Niveau</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16">Prix Unit.</TableHead>
                            <TableHead className="font-black text-slate-400 uppercase text-[10px] tracking-widest h-16 text-right pr-8">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-64 text-center">
                                    <div className="flex flex-col items-center justify-center gap-4">
                                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                                        <p className="font-black text-slate-400 text-sm">Inventaire en cours de synchronisation...</p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : filteredItems.length > 0 ? (
                            filteredItems.map((item) => (
                                <TableRow key={item.id} className="group border-slate-50 hover:bg-slate-50/50 transition-colors">
                                    <TableCell className="px-8 py-6">
                                        <div className="flex flex-col">
                                            <span className="font-black text-slate-900 text-sm leading-tight">{item.name}</span>
                                            <span className="text-[10px] font-black text-slate-300 uppercase mt-1 tracking-tighter">SKU: {item.id.split('-')[0]}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="font-black text-[9px] uppercase tracking-widest px-3 py-1 rounded-lg border-2 border-slate-50 bg-slate-50 text-slate-500">
                                            {item.category}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-col gap-2 w-36">
                                            <div className="flex justify-between items-baseline">
                                                <span className="font-black text-slate-900 text-sm">{item.stock_quantity || 0}</span>
                                                <span className="text-[10px] font-black text-slate-300">/ {item.reorder_level * 4 || 100}</span>
                                            </div>
                                            <Progress
                                                value={Math.min(100, ((item.stock_quantity || 0) / (item.reorder_level * 4 || 100)) * 100)}
                                                className="h-2 rounded-full bg-slate-100"
                                            />
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-center">
                                        {item.stock_quantity <= item.reorder_level ? (
                                            <Badge className="font-black text-[9px] uppercase tracking-widest px-3 py-1 rounded-lg bg-rose-500 text-white animate-pulse border-none">Critique</Badge>
                                        ) : item.stock_quantity <= item.reorder_level * 2 ? (
                                            <Badge className="font-black text-[9px] uppercase tracking-widest px-3 py-1 rounded-lg bg-amber-400 text-white border-none">Alerte</Badge>
                                        ) : (
                                            <Badge className="font-black text-[9px] uppercase tracking-widest px-3 py-1 rounded-lg bg-emerald-500 text-white border-none">Optimal</Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="font-mono font-black text-slate-700 text-sm">
                                        ${(item.unit_price || 0).toFixed(2)}
                                    </TableCell>
                                    <TableCell className="text-right pr-8">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300 hover:text-primary rounded-xl">
                                                    <MoreVertical className="h-5 w-5" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="rounded-2xl border-none shadow-2xl p-2 min-w-[180px]">
                                                <DropdownMenuItem className="rounded-xl font-bold py-3 focus:bg-primary/5 focus:text-primary">
                                                    <ArrowUpRight className="mr-3 h-4 w-4" />
                                                    Réceptionner Stock
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="rounded-xl font-bold py-3 focus:bg-primary/5 focus:text-primary">
                                                    <ArrowDownRight className="mr-3 h-4 w-4 text-rose-500" />
                                                    Ajuster (Perte/Vol)
                                                </DropdownMenuItem>
                                                <DropdownMenuItem className="rounded-xl font-bold py-3 focus:bg-primary/5 focus:text-primary">
                                                    <History className="mr-3 h-4 w-4" />
                                                    Historique Flux
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center text-slate-300 font-bold italic">
                                    Aucun produit trouvé dans cette catégorie.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
