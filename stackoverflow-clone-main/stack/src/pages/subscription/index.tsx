import Mainlayout from "@/layout/Mainlayout";
import React, { useEffect, useMemo, useState } from "react";
import axios from "@/lib/axiosinstance";
import { useAuth } from "@/lib/AuthContext";
import { toast } from "react-toastify";

// Helper: check 10-11 AM IST time window on the client
function isPaymentWindowOpen(): boolean {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const istOffset = 5.5 * 60 * 60000;
  const ist = new Date(utc + istOffset);
  const h = ist.getHours();
  return h === 10; // 10:00 - 10:59 IST
}

interface SubscriptionPlan {
  _id: string;
  name: string;
  price: number; // INR per month
  maxQuestionsPerDay: number; // -1 means unlimited
  description?: string;
}

const Subscription = () => {
  const { user } = useAuth();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);

  const inWindow = useMemo(() => isPaymentWindowOpen(), []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await axios.get("/subscription");
        if (!mounted) return;
        const items: SubscriptionPlan[] = res.data?.data || [];
        // Sort plans by price: free, bronze, silver, gold
        const order = { free: 0, bronze: 1, silver: 2, gold: 3 } as Record<string, number>;
        items.sort((a, b) => (order[a.name?.toLowerCase()] ?? 99) - (order[b.name?.toLowerCase()] ?? 99));
        setPlans(items);
      } catch (e: any) {
        toast.error(e?.response?.data?.message || "Failed to load plans");
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handlePurchase = async (plan: SubscriptionPlan, method: "stripe" | "razorpay") => {
    if (!user?._id) {
      toast.error("Please login first");
      return;
    }
    if (!isPaymentWindowOpen()) {
      toast.error("Payments allowed only between 10-11 AM IST");
      return;
    }
    try {
      setCreating(plan._id + method);
      if (method === "stripe") {
        const resp = await axios.post("/payment/stripe/create-payment-intent", {
          planId: plan._id,
          userId: user._id,
        });
        // Normally you would confirm the payment using Stripe.js
        // For this implementation we immediately confirm on server
        await axios.post("/payment/confirm", {
          userId: user._id,
          planId: plan._id,
          paymentMethod: "stripe",
          paymentDetails: { clientSecret: resp.data?.clientSecret },
        });
      } else {
        const resp = await axios.post("/payment/razorpay/create-order", {
          planId: plan._id,
          userId: user._id,
        });
        await axios.post("/payment/confirm", {
          userId: user._id,
          planId: plan._id,
          paymentMethod: "razorpay",
          paymentDetails: { order: resp.data?.order },
        });
      }
      toast.success(`Activated ${plan.name} plan. Invoice sent to your email.`);
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.message || "Payment failed";
      toast.error(msg);
    } finally {
      setCreating(null);
    }
  };

  return (
    <Mainlayout>
      <div className="max-w-5xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-gray-800 mb-6">Subscription</h1>

        <div className="mb-4 text-sm text-gray-600">
          Payment window (IST): 10:00–10:59. {inWindow ? (
            <span className="text-green-700 font-semibold">Open now</span>
          ) : (
            <span className="text-red-700 font-semibold">Closed</span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((p) => (
            <div key={p._id} className="bg-white rounded-lg shadow p-5 border">
              <div className="text-xl font-semibold capitalize">{p.name}</div>
              <div className="mt-2 text-2xl font-bold">₹{p.price}<span className="text-sm text-gray-500">/month</span></div>
              <div className="mt-2 text-gray-700">
                {p.maxQuestionsPerDay === -1 ? "Unlimited questions/day" : `${p.maxQuestionsPerDay} questions/day`}
              </div>
              {p.description && <div className="mt-2 text-gray-500 text-sm">{p.description}</div>}
              <div className="mt-4 flex gap-2">
                <button
                  disabled={creating === p._id + "stripe" || !inWindow}
                  onClick={() => handlePurchase(p, "stripe")}
                  className={`px-3 py-2 rounded text-white text-sm ${inWindow ? "bg-indigo-600 hover:bg-indigo-700" : "bg-gray-400"}`}
                >
                  {creating === p._id + "stripe" ? "Processing..." : "Buy with Stripe"}
                </button>
                <button
                  disabled={creating === p._id + "razorpay" || !inWindow}
                  onClick={() => handlePurchase(p, "razorpay")}
                  className={`px-3 py-2 rounded text-white text-sm ${inWindow ? "bg-teal-600 hover:bg-teal-700" : "bg-gray-400"}`}
                >
                  {creating === p._id + "razorpay" ? "Processing..." : "Buy with Razorpay"}
                </button>
              </div>
            </div>
          ))}
        </div>

        {plans.length === 0 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <p className="text-gray-600">Loading plans or none configured yet.</p>
          </div>
        )}
      </div>
    </Mainlayout>
  );
};

export default Subscription;
