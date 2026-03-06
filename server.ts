import express from "express";
import { createServer as createViteServer } from "vite";
import Stripe from "stripe";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.get("/api/products", (req, res) => {
    res.json([
      {
        id: "prod_1",
        name: "ERA Essential Hoodie - Black",
        price: 6500, // in cents
        description: "The classic ERA hoodie in midnight black. Premium heavy-weight cotton.",
        image: "https://picsum.photos/seed/blackhoodie/800/800",
      },
      {
        id: "prod_2",
        name: "ERA Signature Hoodie - Grey",
        price: 7000,
        description: "Heather grey hoodie with embroidered ERA logo. Perfect for everyday wear.",
        image: "https://picsum.photos/seed/greyhoodie/800/800",
      },
      {
        id: "prod_3",
        name: "ERA Oversized Hoodie - Cream",
        price: 7500,
        description: "Ultra-comfortable oversized fit in a warm cream colorway.",
        image: "https://picsum.photos/seed/creamhoodie/800/800",
      }
    ]);
  });

  app.post("/api/create-checkout-session", async (req, res) => {
    const { items } = req.body;
    
    if (!process.env.STRIPE_SECRET_KEY) {
      return res.status(500).json({ error: "Stripe secret key is not configured. Please add STRIPE_SECRET_KEY to your environment variables." });
    }

    try {
      const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
      
      const lineItems = items.map((item: any) => ({
        price_data: {
          currency: "usd",
          product_data: {
            name: item.name,
            images: [item.image],
          },
          unit_amount: item.price,
        },
        quantity: item.quantity,
      }));

      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        line_items: lineItems,
        mode: "payment",
        success_url: `${process.env.APP_URL || 'http://localhost:3000'}?success=true`,
        cancel_url: `${process.env.APP_URL || 'http://localhost:3000'}?canceled=true`,
      });

      res.json({ id: session.id });
    } catch (error: any) {
      console.error("Stripe error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
