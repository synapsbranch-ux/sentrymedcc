import { PharmacyQueue } from "@/components/pharmacy/pharmacy-queue";
import { InventoryAlerts } from "@/components/pharmacy/inventory-alerts";
import { BlurFade } from "@/components/ui/blur-fade";
import { Pill, Package, List } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { POSInterface } from "@/components/pharmacy/pos-interface";
import { StockTable } from "@/components/pharmacy/stock-table";

export default function PharmacyPage() {
    return (
        <BlurFade delay={0.1} inView>
            <div className="p-6 space-y-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Pharmacie & Stocks</h1>
                    <p className="text-muted-foreground">Gérez les dispensations et surveillez les niveaux d'inventaire.</p>
                </div>

                <Tabs defaultValue="queue" className="space-y-4">
                    <TabsList>
                        <TabsTrigger value="queue" className="flex items-center gap-2">
                            <List className="h-4 w-4" />
                            File d'attente
                        </TabsTrigger>
                        <TabsTrigger value="pos" className="flex items-center gap-2">
                            <Pill className="h-4 w-4" />
                            Point de Vente (OTC)
                        </TabsTrigger>
                        <TabsTrigger value="inventory" className="flex items-center gap-2">
                            <Package className="h-4 w-4" />
                            Inventaire Complet
                        </TabsTrigger>
                        <TabsTrigger value="alerts" className="flex items-center gap-2">
                            <List className="h-4 w-4" />
                            Alertes Stocks
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="queue" className="space-y-4">
                        <PharmacyQueue />
                    </TabsContent>

                    <TabsContent value="pos" className="space-y-4">
                        <POSInterface />
                    </TabsContent>

                    <TabsContent value="inventory" className="space-y-4">
                        <StockTable />
                    </TabsContent>

                    <TabsContent value="alerts" className="space-y-4">
                        <InventoryAlerts />
                    </TabsContent>
                </Tabs>
            </div>
        </BlurFade>
    );
}
