import React from 'react';
import { DollarSign, Percent, TrendingUp, ShoppingBag, Award, RefreshCw, Users, AlertTriangle } from 'lucide-react';
import { DashboardMetrics } from '../types';
import { motion } from 'motion/react';

interface KPICardsProps {
  metrics: DashboardMetrics;
}

export default function KPICards({ metrics }: KPICardsProps) {
  const cards = [
    {
      id: 'kpi-net-sales',
      title: 'Net Sales',
      value: `$${(metrics.netSales || metrics.totalSales).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      description: 'Total revenue after subtracting discounts',
      icon: DollarSign,
      color: 'from-emerald-500 to-teal-600 text-emerald-600 bg-emerald-50/60 border-emerald-100',
      badge: 'Revenue'
    },
    {
      id: 'kpi-target-achievement',
      title: 'Target Achievement',
      value: `${(metrics.targetAchievement || 0).toFixed(1)}%`,
      description: `Target: $${(metrics.targetSales || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
      icon: Award,
      color: 'from-indigo-500 to-blue-600 text-indigo-600 bg-indigo-50/60 border-indigo-100',
      badge: `${(metrics.targetAchievement || 0) >= 100 ? 'Achieved' : 'In Progress'}`
    },
    {
      id: 'kpi-conversion-rate',
      title: 'Conversion Rate',
      value: `${(metrics.conversionRate || 0).toFixed(2)}%`,
      description: 'Transaction conversion of visitor traffic',
      icon: Users,
      color: 'from-blue-500 to-indigo-600 text-blue-600 bg-blue-50/60 border-blue-100',
      badge: 'Traffic Conv.'
    },
    {
      id: 'kpi-atv',
      title: 'Avg Transaction Value (ATV)',
      value: `$${(metrics.averageTransactionValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      description: 'Average ticket size per checkout',
      icon: ShoppingBag,
      color: 'from-violet-500 to-purple-600 text-violet-600 bg-violet-50/60 border-violet-100',
      badge: 'Ticket Size'
    },
    {
      id: 'kpi-return-rate',
      title: 'Return Rate',
      value: `${(metrics.returnRate || 0).toFixed(2)}%`,
      description: `Returned: $${(metrics.totalReturns || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
      icon: RefreshCw,
      color: 'from-rose-500 to-pink-600 text-rose-600 bg-rose-50/60 border-rose-100',
      badge: 'Returns'
    },
    {
      id: 'kpi-discount-rate',
      title: 'Average Discount Rate',
      value: `${(metrics.averageDiscount || 0).toFixed(1)}%`,
      description: 'Weighted discount applied to sales',
      icon: Percent,
      color: 'from-amber-500 to-orange-600 text-amber-600 bg-amber-50/60 border-amber-100',
      badge: 'Markdowns'
    },
    {
      id: 'kpi-stockout-risk',
      title: 'Stockout Risk Stores',
      value: `${metrics.stockoutRiskCount || 0} Stores`,
      description: 'Active stores with stock level < 20%',
      icon: AlertTriangle,
      color: metrics.stockoutRiskCount > 0 
        ? 'from-red-500 to-orange-600 text-rose-600 bg-rose-50/60 border-rose-100' 
        : 'from-emerald-500 to-teal-600 text-emerald-600 bg-emerald-50/60 border-emerald-100',
      badge: metrics.stockoutRiskCount > 0 ? 'Critical' : 'Healthy'
    },
    {
      id: 'kpi-profit-margin',
      title: 'Net Profit Margin',
      value: `${(metrics.profitMargin || 0).toFixed(1)}%`,
      description: `Net Profit: $${(metrics.totalProfit || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
      icon: TrendingUp,
      color: 'from-sky-500 to-cyan-600 text-sky-600 bg-sky-50/60 border-sky-100',
      badge: 'Profitability'
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5"
    >
      {cards.map((card) => {
        const IconComponent = card.icon;
        return (
          <motion.div
            key={card.id}
            id={card.id}
            variants={itemVariants}
            whileHover={{ y: -3, transition: { duration: 0.2 } }}
            className={`bg-white rounded-2xl border ${card.color.split(' ').slice(2).join(' ')} p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between`}
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{card.title}</p>
                <h4 className="text-2xl font-bold text-slate-900 tracking-tight">{card.value}</h4>
              </div>
              <div className="p-2.5 rounded-xl bg-white shadow-sm border text-slate-700">
                <IconComponent className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-50/60 flex items-center justify-between text-xs text-slate-500">
              <span className="truncate max-w-[170px]">{card.description}</span>
              <span className="font-semibold bg-white border px-2 py-0.5 rounded text-[10px] uppercase tracking-wider text-slate-600">
                {card.badge}
              </span>
            </div>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
