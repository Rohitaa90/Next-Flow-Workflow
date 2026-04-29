"use client";

import React from "react";
import { Check } from "lucide-react";

const plans = [
  {
    name: "Free",
    price: "$0",
    description: "Perfect for exploring AI workflows.",
    features: ["5 Workflows", "Standard Support", "Basic Nodes", "Community Access"],
    cta: "Start for Free",
    featured: false
  },
  {
    name: "Pro",
    price: "$29",
    description: "For professionals and power users.",
    features: ["Unlimited Workflows", "Priority Support", "Custom Nodes", "API Access", "Early Features"],
    cta: "Get Started",
    featured: true
  },
  {
    name: "Enterprise",
    price: "Custom",
    description: "Built for teams and large scale operations.",
    features: ["Dedicated Support", "Custom Integrations", "On-premise Options", "Team Management", "SSO"],
    cta: "Contact Sales",
    featured: false
  }
];

export const Pricing = () => {
  return (
    <section id="pricing" className="py-32 px-4 bg-black relative border-t border-white/5">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">Simple, Transparent Pricing.</h2>
          <p className="text-xl text-white/50">Choose the plan that's right for your creative ambition.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((p, i) => (
            <div 
              key={i}
              className={`p-10 rounded-3xl border ${
                p.featured 
                ? "border-white bg-white/[0.03] shadow-[0_0_50px_-12px_rgba(255,255,255,0.2)]" 
                : "border-white/10 bg-transparent"
              } flex flex-col gap-8 transition-transform hover:scale-[1.02]`}
            >
              <div>
                <h3 className="text-xl font-bold mb-2">{p.name}</h3>
                <div className="flex items-baseline gap-1">
                  <span className="text-5xl font-bold tracking-tighter">{p.price}</span>
                  {p.price !== "Custom" && <span className="text-white/40 font-medium">/mo</span>}
                </div>
                <p className="mt-4 text-white/50 font-medium leading-relaxed">
                  {p.description}
                </p>
              </div>

              <div className="flex flex-col gap-4">
                {p.features.map((f, j) => (
                  <div key={j} className="flex items-center gap-3 text-sm font-medium text-white/80">
                    <Check className="w-4 h-4 text-white" />
                    {f}
                  </div>
                ))}
              </div>

              <button className={`mt-auto w-full py-4 rounded-full font-bold transition-all ${
                p.featured 
                ? "bg-white text-black hover:bg-white/90" 
                : "border border-white/10 text-white hover:bg-white/5"
              }`}>
                {p.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
