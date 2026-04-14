import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, User as UserIcon, LogOut, Package, LayoutDashboard, Search, Star, ArrowRight, CheckCircle2, Clock, Truck, ShoppingBag, Bike, Home as HomeIcon, MapPin, CreditCard, Wallet } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { io } from 'socket.io-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { api } from './lib/api';
import { User, Product, Order, CartItem } from './types';
import { getRecommendations } from './lib/gemini';

const socket = io();

// --- Components ---

const Navbar = ({ user, cartCount, onLogout, searchQuery, setSearchQuery, selectedCategory, setSelectedCategory }: { 
  user: User | null, 
  cartCount: number, 
  onLogout: () => void,
  searchQuery: string,
  setSearchQuery: (q: string) => void,
  selectedCategory: string,
  setSelectedCategory: (c: string) => void
}) => (
  <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
    <div className="container mx-auto flex h-16 items-center justify-between px-4">
      <div className="flex items-center gap-4">
        {user && (
          <Sheet>
            <SheetTrigger render={
              <Button variant="ghost" size="icon" className="rounded-full">
                <UserIcon className="h-5 w-5" />
              </Button>
            } />
            <SheetContent side="left" className="w-[300px] sm:w-[400px]">
              <SheetHeader className="mb-8">
                <SheetTitle className="text-2xl font-bold tracking-tighter">Your Profile</SheetTitle>
              </SheetHeader>
              <div className="space-y-6">
                <div className="flex items-center gap-4 p-4 rounded-2xl bg-muted/50">
                  <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-2xl font-bold">
                    {user.displayName[0].toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">{user.displayName}</h3>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <Badge variant="secondary" className="mt-1 capitalize">{user.role}</Badge>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="text-sm font-bold uppercase tracking-widest opacity-50">Account Details</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between py-2 border-b border-muted">
                      <span className="text-sm text-muted-foreground">Member Since</span>
                      <span className="text-sm font-medium">April 2026</span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-muted">
                      <span className="text-sm text-muted-foreground">Total Orders</span>
                      <span className="text-sm font-medium">12</span>
                    </div>
                  </div>
                </div>

                <Button variant="destructive" className="w-full rounded-xl" onClick={onLogout}>
                  <LogOut className="mr-2 h-4 w-4" /> Logout
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        )}
        <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tighter">
          <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground">A</div>
          AuraShop
        </Link>
      </div>
      
      <div className="flex items-center gap-4">
        <div className="relative hidden md:block">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            type="search" 
            placeholder="Search products..." 
            className="w-[300px] pl-8 rounded-full bg-muted/50 border-none focus-visible:ring-1"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <Link to="/cart">
          <Button variant="ghost" size="icon" className="relative">
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-[10px]" variant="destructive">
                {cartCount}
              </Badge>
            )}
          </Button>
        </Link>

        {user ? (
          <div className="flex items-center gap-2">
            {user.role === 'admin' && (
              <Link to="/admin">
                <Button variant="ghost" size="icon">
                  <LayoutDashboard className="h-5 w-5" />
                </Button>
              </Link>
            )}
            <Link to="/orders">
              <Button variant="ghost" size="icon">
                <Package className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        ) : (
          <Link to="/login">
            <Button variant="default" className="rounded-full px-6">Login</Button>
          </Link>
        )}
      </div>
    </div>
  </nav>
);

const ProductCard = ({ product, onAddToCart }: { product: Product, onAddToCart: (p: Product) => void, key?: any }) => (
  <motion.div
    whileHover={{ y: -5 }}
    transition={{ type: "spring", stiffness: 300 }}
  >
    <Card className="overflow-hidden border-none shadow-sm bg-muted/30">
      <div className="aspect-square relative overflow-hidden">
        <img 
          src={product.image} 
          alt={product.name} 
          className="object-cover w-full h-full transition-transform hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <Badge className="absolute top-2 right-2 bg-background/80 backdrop-blur text-foreground border-none">
          {product.category}
        </Badge>
      </div>
      <CardHeader className="p-4 pb-0">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg font-semibold leading-tight">{product.name}</CardTitle>
          <div className="flex items-center gap-1 text-yellow-500">
            <Star className="h-3 w-3 fill-current" />
            <span className="text-xs font-medium text-foreground">{product.rating}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-2">
        <p className="text-sm text-muted-foreground line-clamp-2">{product.description}</p>
      </CardContent>
      <CardFooter className="p-4 pt-0 flex items-center justify-between">
        <span className="text-xl font-bold">${product.price}</span>
        <Button size="sm" onClick={() => onAddToCart(product)} className="rounded-full">
          Add to Cart
        </Button>
      </CardFooter>
    </Card>
  </motion.div>
);

const SplashScreen = () => {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: "easeInOut" }}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background"
    >
      <div className="flex flex-col items-center gap-12">
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 1 }}
          className="text-6xl md:text-8xl font-black tracking-tighter text-primary"
        >
          AURASHOP
        </motion.h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          transition={{ delay: 1, duration: 1 }}
          className="text-[10px] font-bold uppercase tracking-[0.3em] -mt-8 mb-4 text-center"
        >
          International Edition • US Exclusive
        </motion.p>

        <div className="flex gap-8 md:gap-16">
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 1.5, duration: 0.5 }}
            className="flex flex-col items-center gap-2"
          >
            <div className="p-4 rounded-2xl bg-muted">
              <ShoppingBag className="h-8 w-8 md:h-12 md:w-12 text-primary" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Quality</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 2.5, duration: 0.5 }}
            className="flex flex-col items-center gap-2"
          >
            <div className="p-4 rounded-2xl bg-muted">
              <ShoppingCart className="h-8 w-8 md:h-12 md:w-12 text-primary" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Ordering</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 3.5, duration: 0.5 }}
            className="flex flex-col items-center gap-2"
          >
            <div className="p-4 rounded-2xl bg-muted">
              <Bike className="h-8 w-8 md:h-12 md:w-12 text-primary" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Delivery</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 4.5, duration: 0.5 }}
            className="flex flex-col items-center gap-2"
          >
            <div className="p-4 rounded-2xl bg-muted">
              <HomeIcon className="h-8 w-8 md:h-12 md:w-12 text-primary" />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Home</span>
          </motion.div>
        </div>
      </div>

      <motion.div
        initial={{ width: 0 }}
        animate={{ width: "200px" }}
        transition={{ delay: 0.5, duration: 5, ease: "linear" }}
        className="absolute bottom-20 h-1 bg-primary/20 overflow-hidden rounded-full"
      >
        <motion.div
          initial={{ x: "-100%" }}
          animate={{ x: "0%" }}
          transition={{ delay: 0.5, duration: 5, ease: "linear" }}
          className="h-full w-full bg-primary"
        />
      </motion.div>
    </motion.div>
  );
};

// --- Pages ---

const Home = ({ products, onAddToCart, recommendations, selectedCategory, setSelectedCategory }: { 
  products: Product[], 
  onAddToCart: (p: Product) => void, 
  recommendations: Product[],
  selectedCategory: string,
  setSelectedCategory: (c: string) => void
}) => (
  <div className="container mx-auto px-4 py-8">
    <section className="mb-12">
      <div className="rounded-3xl bg-primary/5 p-8 md:p-16 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="max-w-xl">
          <div className="flex gap-2 mb-4">
            <Badge className="bg-primary/10 text-primary hover:bg-primary/10 border-none">International Edition</Badge>
            <Badge variant="outline" className="border-primary text-primary">🇺🇸 US Exclusive</Badge>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tighter mb-6">Premium Shopping, Exclusively for America.</h1>
          <p className="text-lg text-muted-foreground mb-8">Experience the gold standard of international e-commerce. Curated premium products delivered across the United States.</p>
          <Button size="lg" className="rounded-full px-8 gap-2">
            Shop Now <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="relative w-full max-w-sm aspect-square rounded-full bg-gradient-to-br from-primary/20 to-transparent flex items-center justify-center">
          <img src="https://picsum.photos/seed/aura/600/600" className="w-4/5 h-4/5 object-cover rounded-full shadow-2xl" referrerPolicy="no-referrer" />
        </div>
      </div>
    </section>

    {recommendations.length > 0 && (
      <section className="mb-12">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Star className="h-5 w-5 text-primary" /> Recommended for You
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {recommendations.map(p => (
            <ProductCard key={p.id} product={p} onAddToCart={onAddToCart} />
          ))}
        </div>
      </section>
    )}

    <section>
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-6 gap-4">
        <h2 className="text-2xl font-bold">Featured Products</h2>
        <div className="flex flex-wrap gap-2">
          {['All', 'Electronics', 'Fitness', 'Accessories', 'Furniture'].map(cat => (
            <Button 
              key={cat} 
              variant={selectedCategory === cat ? "default" : "ghost"} 
              size="sm" 
              className="rounded-full"
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.length > 0 ? (
          products.map(p => (
            <ProductCard key={p.id} product={p} onAddToCart={onAddToCart} />
          ))
        ) : (
          <div className="col-span-full py-20 text-center bg-muted/20 rounded-3xl">
            <p className="text-muted-foreground">No products found matching your criteria.</p>
          </div>
        )}
      </div>
    </section>
  </div>
);

const Cart = ({ cart, onUpdateQty, onRemove, onCheckout }: { cart: CartItem[], onUpdateQty: (id: number, q: number) => void, onRemove: (id: number) => void, onCheckout: (address: any, paymentMethod: string, upiId?: string) => void }) => {
  const [step, setStep] = useState<'cart' | 'address' | 'payment'>('cart');
  const [address, setAddress] = useState({ addressLine: '', city: '', state: '', zipCode: '' });
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [selectedUpiApp, setSelectedUpiApp] = useState('GPay');
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  
  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center gap-4 mb-8">
        <h1 className="text-3xl font-bold">Checkout</h1>
        <Badge variant="outline" className="text-primary border-primary">🇺🇸 US Exclusive</Badge>
        <div className="flex items-center gap-2 ml-auto">
          <div className={`h-2 w-8 rounded-full ${step === 'cart' ? 'bg-primary' : 'bg-muted'}`} />
          <div className={`h-2 w-8 rounded-full ${step === 'address' ? 'bg-primary' : 'bg-muted'}`} />
          <div className={`h-2 w-8 rounded-full ${step === 'payment' ? 'bg-primary' : 'bg-muted'}`} />
        </div>
      </div>

      {cart.length === 0 ? (
        <div className="text-center py-20 bg-muted/20 rounded-3xl">
          <ShoppingCart className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-20" />
          <p className="text-xl text-muted-foreground">Your cart is empty</p>
          <Link to="/"><Button className="mt-4 rounded-full">Go Shopping</Button></Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {step === 'cart' && (
              <div className="space-y-4">
                {cart.map(item => (
                  <Card key={item.id} className="border-none bg-muted/30">
                    <CardContent className="p-4 flex gap-4">
                      <img src={item.image} className="h-24 w-24 object-cover rounded-xl" referrerPolicy="no-referrer" />
                      <div className="flex-1">
                        <h3 className="font-semibold">{item.name}</h3>
                        <p className="text-sm text-muted-foreground">${item.price}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => onUpdateQty(item.id, item.quantity - 1)}>-</Button>
                          <span className="w-8 text-center text-sm">{item.quantity}</span>
                          <Button variant="outline" size="icon" className="h-8 w-8 rounded-full" onClick={() => onUpdateQty(item.id, item.quantity + 1)}>+</Button>
                          <Button variant="ghost" size="sm" className="ml-auto text-destructive" onClick={() => onRemove(item.id)}>Remove</Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {step === 'address' && (
              <Card className="border-none bg-muted/30 p-6">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-primary" /> Delivery Address (US Only)
                </h2>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Street Address</label>
                    <Input 
                      placeholder="e.g. 123 Main St, Apt 4B" 
                      value={address.addressLine} 
                      onChange={e => setAddress({...address, addressLine: e.target.value})}
                      className="rounded-xl"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">City</label>
                      <Input 
                        placeholder="City" 
                        value={address.city} 
                        onChange={e => setAddress({...address, city: e.target.value})}
                        className="rounded-xl"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">State</label>
                      <Input 
                        placeholder="State (e.g. NY)" 
                        value={address.state} 
                        onChange={e => setAddress({...address, state: e.target.value})}
                        className="rounded-xl"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Zip Code</label>
                      <Input 
                        placeholder="5-digit Zip" 
                        value={address.zipCode} 
                        onChange={e => setAddress({...address, zipCode: e.target.value})}
                        className="rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {step === 'payment' && (
              <Card className="border-none bg-muted/30 p-6">
                <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" /> Payment Method
                </h2>
                <div className="space-y-6">
                  <div className="space-y-3">
                    <div 
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-4 ${paymentMethod === 'upi' ? 'border-primary bg-primary/5' : 'border-transparent bg-muted/50'}`}
                      onClick={() => setPaymentMethod('upi')}
                    >
                      <Wallet className="h-6 w-6 text-primary" />
                      <div>
                        <p className="font-bold">UPI Payment</p>
                        <p className="text-xs text-muted-foreground">Pay via UPI Apps or ID</p>
                      </div>
                    </div>
                    <div 
                      className={`p-4 rounded-2xl border-2 cursor-pointer transition-all flex items-center gap-4 ${paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'border-transparent bg-muted/50'}`}
                      onClick={() => setPaymentMethod('cod')}
                    >
                      <Truck className="h-6 w-6 text-primary" />
                      <div>
                        <p className="font-bold">Cash on Delivery</p>
                        <p className="text-xs text-muted-foreground">Pay when you receive your order</p>
                      </div>
                    </div>
                  </div>

                  {paymentMethod === 'upi' && (
                    <motion.div 
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-4 p-4 rounded-2xl bg-background/50 border border-muted"
                    >
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Select UPI App</label>
                        <div className="flex gap-2">
                          {['GPay', 'PhonePe', 'Paytm', 'Other'].map(app => (
                            <Button 
                              key={app}
                              variant={selectedUpiApp === app ? "default" : "outline"}
                              size="sm"
                              className="rounded-full flex-1"
                              onClick={() => setSelectedUpiApp(app)}
                            >
                              {app}
                            </Button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Enter UPI ID</label>
                        <Input 
                          placeholder="username@upi" 
                          value={upiId} 
                          onChange={e => setUpiId(e.target.value)}
                          className="rounded-xl"
                        />
                      </div>
                    </motion.div>
                  )}
                </div>
              </Card>
            )}
          </div>

          <div className="lg:col-span-1">
            <Card className="border-none bg-muted/50 p-6 sticky top-24">
              <h2 className="text-xl font-bold mb-4">Order Summary</h2>
              <div className="space-y-2 mb-6">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>${total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Shipping (US)</span>
                  <span>Free</span>
                </div>
                <Separator className="my-4" />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>${total.toFixed(2)}</span>
                </div>
              </div>
              
              {step === 'cart' && (
                <Button className="w-full rounded-full py-6 text-lg" onClick={() => setStep('address')}>Continue to Address</Button>
              )}
              {step === 'address' && (
                <div className="space-y-2">
                  <Button className="w-full rounded-full py-6 text-lg" onClick={() => setStep('payment')} disabled={!address.addressLine || !address.city || !address.state || !address.zipCode}>Continue to Payment</Button>
                  <Button variant="ghost" className="w-full" onClick={() => setStep('cart')}>Back to Cart</Button>
                </div>
              )}
              {step === 'payment' && (
                <div className="space-y-2">
                  <Button 
                    className="w-full rounded-full py-6 text-lg" 
                    onClick={() => onCheckout(address, paymentMethod, paymentMethod === 'upi' ? upiId : undefined)}
                    disabled={paymentMethod === 'upi' && !upiId}
                  >
                    Place Order
                  </Button>
                  <Button variant="ghost" className="w-full" onClick={() => setStep('address')}>Back to Address</Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

const Orders = ({ orders }: { orders: Order[] }) => {
  const [trackingStatus, setTrackingStatus] = useState<Record<number, string>>({});

  useEffect(() => {
    orders.forEach(order => {
      socket.emit('join-order', order.id);
    });

    socket.on('order-status-update', ({ orderId, status }) => {
      setTrackingStatus(prev => ({ ...prev, [orderId]: status }));
      toast.info(`Order #${orderId} status updated to ${status}`);
    });

    return () => {
      socket.off('order-status-update');
    };
  }, [orders]);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-8">Order History</h1>
      <div className="space-y-6">
        {orders.map(order => (
          <Card key={order.id} className="border-none bg-muted/30">
            <CardHeader className="flex flex-row items-center justify-between p-6 pb-2">
              <div>
                <CardTitle className="text-lg">Order #{order.id}</CardTitle>
                <p className="text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleDateString()}</p>
              </div>
              <Badge variant={order.status === 'delivered' ? 'default' : 'secondary'} className="capitalize">
                {trackingStatus[order.id] || order.status}
              </Badge>
            </CardHeader>
            <CardContent className="p-6 pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 p-4 rounded-2xl bg-muted/20">
                <div>
                  <p className="text-[10px] uppercase font-bold opacity-50 mb-1">Delivery Address</p>
                  <p className="text-sm">{order.addressLine}</p>
                  <p className="text-sm">{order.city}, {order.state} {order.zipCode}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold opacity-50 mb-1">Payment Details</p>
                  <p className="text-sm capitalize">{order.paymentMethod === 'upi' ? 'UPI Payment' : 'Cash on Delivery'}</p>
                  {order.upiId && <p className="text-xs text-muted-foreground">UPI ID: {order.upiId}</p>}
                </div>
              </div>
              <div className="flex items-center justify-between mt-4">
                <div className="flex gap-4">
                  <div className="flex flex-col items-center gap-1">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center ${['pending', 'shipped', 'delivered'].includes(trackingStatus[order.id] || order.status) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      <Clock className="h-4 w-4" />
                    </div>
                    <span className="text-[10px] uppercase font-bold opacity-50">Pending</span>
                  </div>
                  <div className="w-12 h-[2px] bg-muted mt-4" />
                  <div className="flex flex-col items-center gap-1">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center ${['shipped', 'delivered'].includes(trackingStatus[order.id] || order.status) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      <Truck className="h-4 w-4" />
                    </div>
                    <span className="text-[10px] uppercase font-bold opacity-50">Shipped</span>
                  </div>
                  <div className="w-12 h-[2px] bg-muted mt-4" />
                  <div className="flex flex-col items-center gap-1">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center ${(trackingStatus[order.id] || order.status) === 'delivered' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <span className="text-[10px] uppercase font-bold opacity-50">Delivered</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Total Amount</p>
                  <p className="text-xl font-bold">${order.total.toFixed(2)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

const Login = ({ onLogin }: { onLogin: (user: User, token: string) => void }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = isRegister 
        ? await api.auth.register({ email, password, displayName: email.split('@')[0] })
        : await api.auth.login({ email, password });
      onLogin(res.user, res.token);
      navigate('/');
      toast.success(`Welcome back, ${res.user.displayName}!`);
    } catch (err) {
      toast.error("Authentication failed. Please check your credentials.");
    }
  };

  return (
    <div className="container mx-auto flex items-center justify-center min-h-[80vh] px-4">
      <Card className="w-full max-w-md border-none shadow-xl p-6">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold tracking-tighter">{isRegister ? 'Create Account' : 'Welcome Back'}</CardTitle>
          <p className="text-muted-foreground">{isRegister ? 'Join AuraShop today' : 'Login to your account'}</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Email</label>
              <Input type="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} required className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Password</label>
              <Input type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required className="rounded-xl" />
            </div>
            <Button type="submit" className="w-full rounded-xl py-6 text-lg">
              {isRegister ? 'Sign Up' : 'Login'}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center">
          <Button variant="link" onClick={() => setIsRegister(!isRegister)}>
            {isRegister ? 'Already have an account? Login' : "Don't have an account? Sign Up"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
};

// --- Main App ---

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 6000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
    loadProducts();
  }, []);

  useEffect(() => {
    if (user) {
      loadOrders();
    }
  }, [user]);

  useEffect(() => {
    if (history.length > 0 && products.length > 0) {
      const timer = setTimeout(async () => {
        const recIds = await getRecommendations(history, products);
        const recs = products.filter(p => recIds.includes(p.id));
        setRecommendations(recs);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [history, products]);

  const loadProducts = async () => {
    const data = await api.products.getAll();
    setProducts(data);
  };

  const loadOrders = async () => {
    const data = await api.orders.getMy();
    setOrders(data);
  };

  const handleLogin = (user: User, token: string) => {
    setUser(user);
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('token', token);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    toast.info("Logged out successfully");
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setHistory(prev => [...new Set([...prev, product.name])].slice(-5));
    toast.success(`${product.name} added to cart`);
  };

  const updateCartQty = (id: number, qty: number) => {
    if (qty < 1) return;
    setCart(prev => prev.map(item => item.id === id ? { ...item, quantity: qty } : item));
  };

  const removeFromCart = (id: number) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const handleCheckout = async (address: any, paymentMethod: string, upiId?: string) => {
    if (!user) {
      toast.error("Please login to place an order");
      return;
    }
    try {
      const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      await api.orders.create({ items: cart, total, address, paymentMethod, upiId });
      setCart([]);
      loadOrders();
      toast.success("Order placed successfully!");
      navigate('/orders');
    } catch (err) {
      toast.error("Checkout failed. Please try again.");
    }
  };

  const filteredProducts = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-background font-sans antialiased">
      <AnimatePresence mode="wait">
        {showSplash ? (
          <SplashScreen key="splash" />
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="bg-primary text-primary-foreground py-1.5 px-4 text-center text-[10px] font-bold uppercase tracking-[0.2em]">
              🇺🇸 Exclusive to United States — Premium International Standards
            </div>
            <Navbar 
              user={user} 
              cartCount={cart.reduce((s, i) => s + i.quantity, 0)} 
              onLogout={handleLogout}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              selectedCategory={selectedCategory}
              setSelectedCategory={setSelectedCategory}
            />
            <main className="pb-20">
              <Routes>
                <Route path="/" element={
                  <Home 
                    products={filteredProducts} 
                    onAddToCart={addToCart} 
                    recommendations={recommendations}
                    selectedCategory={selectedCategory}
                    setSelectedCategory={setSelectedCategory}
                  />
                } />
                <Route path="/cart" element={<Cart cart={cart} onUpdateQty={updateCartQty} onRemove={removeFromCart} onCheckout={handleCheckout} />} />
                <Route path="/orders" element={<Orders orders={orders} />} />
                <Route path="/login" element={<Login onLogin={handleLogin} />} />
                {/* Admin routes would go here */}
              </Routes>
            </main>
          </motion.div>
        )}
      </AnimatePresence>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default function AppWrapper() {
  return (
    <Router>
      <App />
    </Router>
  );
}
