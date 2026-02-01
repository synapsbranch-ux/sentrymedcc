import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, TrendingDown, Package, Plus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getInventory } from "@/services/inventory";
import type { InventoryItem } from "@/services/inventory";

export function InventoryAlerts() {
    const [lowStockItems, setLowStockItems] = useState<InventoryItem[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchInventory = async () => {
            try {
                setLoading(true);
                const data = await getInventory();
                const items = Array.isArray(data) ? data : [];
                const alerts = items.filter((item: InventoryItem) => item.stock_level_total <= (item.min_stock_level || 5));
                setLowStockItems(alerts);
            } catch (error) {
                console.error("Failed to load inventory alerts", error);
            } finally {
                setLoading(false);
            }
        };

        fetchInventory();
    }, []);

    if (loading) {
        return <div className="flex justify-center p-8"><Loader2 className="animate-spin h-6 w-6 text-muted-foreground" /></div>;
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {lowStockItems.map((item) => (
                <Card key={item.id} className="border-l-4 border-l-red-500 overflow-hidden group hover:shadow-md transition-all">
                    <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                            <div className="flex items-center gap-2">
                                <div className="p-2 bg-red-50 rounded-lg">
                                    <AlertTriangle className="h-4 w-4 text-red-500" />
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm leading-tight">{item.name}</h4>
                                    <span className="text-[10px] text-muted-foreground uppercase">{item.category}</span>
                                </div>
                            </div>
                            <Badge variant="destructive" className="text-[10px] py-0 h-5">STOCK BAS</Badge>
                        </div>

                        <div className="flex items-center justify-between bg-muted/30 p-2 rounded-md mb-3">
                            <div className="flex flex-col">
                                <span className="text-[10px] text-muted-foreground uppercase">Actuel</span>
                                <span className="text-lg font-bold text-red-600">{item.stock_level_total}</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <TrendingDown className="h-4 w-4 text-muted-foreground/30" />
                            </div>
                            <div className="flex flex-col text-right">
                                <span className="text-[10px] text-muted-foreground uppercase">Seuil Min.</span>
                                <span className="text-lg font-bold">{item.min_stock_level || 5}</span>
                            </div>
                        </div>

                        <Button size="sm" variant="outline" className="w-full text-xs h-8 border-primary/20 hover:bg-primary/5 hover:text-primary group-hover:bg-primary group-hover:text-white transition-all">
                            <Plus className="h-3 w-3 mr-1" />
                            Réapprovisionner
                        </Button>
                    </CardContent>
                </Card>
            ))}

            {lowStockItems.length === 0 && (
                <div className="col-span-full py-10 flex flex-col items-center justify-center bg-muted/10 border border-dashed rounded-xl">
                    <Package className="h-10 w-10 text-muted-foreground/20 mb-2" />
                    <p className="text-muted-foreground text-sm">Tous les niveaux de stock sont optimaux.</p>
                </div>
            )}
        </div>
    );
}
