import { useState, useEffect } from "react";
import {
    Search,
    ShoppingCart,
    Trash2,
    Plus,
    Minus,
    CreditCard,
    Banknote,
    Smartphone,
    Loader2
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { searchPharmacyProducts, checkoutPOS } from "@/services/pharmacy";
import type { PharmacyProduct } from "@/services/pharmacy";

interface CartItem {
    id: string; // product_id
    name: string;
    price: number; // in cents
    quantity: number;
}

export function POSInterface() {
    const [search, setSearch] = useState("");
    const [cart, setCart] = useState<CartItem[]>([]);
    const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
    const [searchResults, setSearchResults] = useState<PharmacyProduct[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [isCheckingOut, setIsCheckingOut] = useState(false);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            if (search.trim().length >= 2) {
                performSearch(search);
            } else {
                setSearchResults([]);
            }
        }, 500);
        return () => clearTimeout(timer);
    }, [search]);

    const performSearch = async (query: string) => {
        setIsSearching(true);
        try {
            const results = await searchPharmacyProducts(query);
            setSearchResults(results);
        } catch (error) {
            console.error("Search failed:", error);
        } finally {
            setIsSearching(false);
        }
    };

    const addToCart = (product: PharmacyProduct) => {
        const existing = cart.find(item => item.id === product.id);
        if (existing) {
            setCart(cart.map(item =>
                item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
            ));
        } else {
            setCart([...cart, {
                id: product.id,
                name: product.name,
                price: product.price_cents,
                quantity: 1
            }]);
        }
    };

    const updateQuantity = (id: string, delta: number) => {
        setCart(cart.map(item => {
            if (item.id === id) {
                const newQty = Math.max(0, item.quantity + delta);
                return { ...item, quantity: newQty };
            }
            return item;
        }).filter(item => item.quantity > 0));
    };

    // Calculate total in CENTS first
    const totalCents = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const totalDollars = totalCents / 100;

    const handleCheckout = async () => {
        if (!paymentMethod) return;
        setIsCheckingOut(true);

        const payload = {
            items: cart.map(item => ({
                product_id: item.id,
                quantity: item.quantity,
                price_cents: item.price
            })),
            payment_method: paymentMethod as 'cash' | 'card' | 'insurance', // Cast to expected type
            buyer_name: "Walk-in Customer" // Can be enhanced later
        };

        try {
            await checkoutPOS(payload);
            toast.success("Vente terminée", {
                description: `Reçu généré pour un montant de ${totalDollars.toFixed(2)} USD.`
            });
            setCart([]);
            setPaymentMethod(null);
            setSearch("");
            setSearchResults([]);
        } catch (error) {
            toast.error("Échec de la vente. Veuillez réessayer.");
        } finally {
            setIsCheckingOut(false);
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-250px)]">
            {/* Product Catalog */}
            <div className="lg:col-span-2 space-y-4 flex flex-col h-full">
                <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Rechercher un produit (nom ou SKU)..."
                        className="pl-9 h-12 text-lg shadow-sm"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    {isSearching && (
                        <div className="absolute right-3 top-3">
                            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                        </div>
                    )}
                </div>

                <ScrollArea className="flex-1 bg-muted/10 rounded-xl border border-dashed p-4 h-full">
                    {searchResults.length === 0 && search.length < 2 ? (
                        <div className="flex flex-col items-center justify-center h-full text-muted-foreground opacity-50">
                            <Search className="h-12 w-12 mb-2" />
                            <p>Commencez à taper pour rechercher...</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {searchResults.map((item) => (
                                <Card key={item.id} className="hover:border-primary/50 transition-colors cursor-pointer group" onClick={() => addToCart(item)}>
                                    <CardContent className="p-4 flex justify-between items-center">
                                        <div>
                                            <h4 className="font-bold">{item.name}</h4>
                                            <p className="text-xs text-muted-foreground">SKU: {item.sku}</p>
                                            <div className="flex items-center gap-2 mt-2">
                                                <Badge variant="outline" className="font-mono text-primary font-bold">
                                                    {(item.price_cents / 100).toFixed(2)} USD
                                                </Badge>
                                                <span className="text-xs text-muted-foreground">
                                                    Stock: {item.stock_level ?? "N/A"}
                                                </span>
                                            </div>
                                        </div>
                                        <Button size="icon" variant="ghost" className="rounded-full group-hover:bg-primary group-hover:text-white">
                                            <Plus className="h-5 w-5" />
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </ScrollArea>
            </div>

            {/* Cart & Checkout */}
            <Card className="flex flex-col shadow-lg border-primary/10 h-full">
                <CardHeader className="bg-primary/5 border-b py-4">
                    <CardTitle className="text-lg flex items-center gap-2">
                        <ShoppingCart className="h-5 w-5 text-primary" />
                        Panier Actuel
                    </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 p-0 overflow-hidden flex flex-col">
                    <ScrollArea className="flex-1 p-4">
                        {cart.length === 0 ? (
                            <div className="h-40 flex flex-col items-center justify-center text-muted-foreground italic">
                                <ShoppingCart className="h-8 w-8 mb-2 opacity-20" />
                                Le panier est vide
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {cart.map((item) => (
                                    <div key={item.id} className="flex flex-col gap-2">
                                        <div className="flex justify-between font-bold text-sm">
                                            <span>{item.name}</span>
                                            <span>{((item.price * item.quantity) / 100).toFixed(2)} USD</span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <div className="flex items-center border rounded-md">
                                                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-none" onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, -1); }}>
                                                    <Minus className="h-3 w-3" />
                                                </Button>
                                                <span className="w-8 text-center text-xs font-mono font-bold">{item.quantity}</span>
                                                <Button variant="ghost" size="icon" className="h-7 w-7 rounded-none" onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, 1); }}>
                                                    <Plus className="h-3 w-3" />
                                                </Button>
                                            </div>
                                            <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, -item.quantity); }}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>

                    <div className="p-4 bg-muted/50 border-t space-y-4">
                        <div className="space-y-2">
                            <div className="flex justify-between text-sm text-muted-foreground">
                                <span>Sous-total</span>
                                <span>{totalDollars.toFixed(2)} USD</span>
                            </div>
                            <div className="flex justify-between text-xl font-bold text-primary">
                                <span>Total</span>
                                <span>{totalDollars.toFixed(2)} USD</span>
                            </div>
                        </div>

                        <Separator />

                        <div className="grid grid-cols-3 gap-2">
                            <Button
                                variant={paymentMethod === "Cash" ? "default" : "outline"}
                                className="flex-col h-16 gap-1"
                                onClick={() => setPaymentMethod("Cash")}
                            >
                                <Banknote className="h-5 w-5" />
                                <span className="text-[10px]">Espèces</span>
                            </Button>
                            <Button
                                variant={paymentMethod === "Card" ? "default" : "outline"}
                                className="flex-col h-16 gap-1"
                                onClick={() => setPaymentMethod("Card")}
                            >
                                <CreditCard className="h-5 w-5" />
                                <span className="text-[10px]">Carte</span>
                            </Button>
                            <Button
                                variant={paymentMethod === "Mobile" ? "default" : "outline"}
                                className="flex-col h-16 gap-1"
                                onClick={() => setPaymentMethod("Mobile")}
                            >
                                <Smartphone className="h-5 w-5" />
                                <span className="text-[10px]">Mobile</span>
                            </Button>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="p-4 border-t">
                    <Button
                        className="w-full bg-primary h-12 font-bold text-lg shadow-md hover:shadow-lg transition-all"
                        disabled={cart.length === 0 || !paymentMethod || isCheckingOut}
                        onClick={handleCheckout}
                    >
                        {isCheckingOut ? (
                            <Loader2 className="h-6 w-6 animate-spin" />
                        ) : (
                            `Payer ${totalDollars.toFixed(2)} USD`
                        )}
                    </Button>
                </CardFooter>
            </Card>
        </div>
    );
}
