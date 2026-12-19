export const SYSTEM_PARAMS = {
  targetUtilisation: 0.70,
  minInstances: 1,
  scaleUpDelayHours: 1,
  hoursPerMonth: 720,
  hoursPerDay: 24,
} as const;

export const RATE_CARD = {
  iaas: {
    small:  { name: "IaaS VM Small (2 vCPU, 4 GB)",  pricePerHour: 4,  capacityRps: 100 },
    medium: { name: "IaaS VM Medium (4 vCPU, 8 GB)", pricePerHour: 8,  capacityRps: 200 },
    large:  { name: "IaaS VM Large (8 vCPU, 16 GB)", pricePerHour: 16, capacityRps: 400 },
  },
  reservedDiscount: 0.40,
  paas: {
    name: "PaaS App Instance",
    pricePerHour: 6,
    capacityRps: 150,
  },
  saas: {
    name: "SaaS Subscription",
    pricePerUserPerMonth: 150,
  },
  onPremise: {
    name: "On-Premise Server (= VM Large)",
    capexOneTime: 240000,
    amortizeMonths: 36,
    monthlyPowerAndUpkeep: 3000,
    capacityRps: 400,
  },
  storagePerGbMonth: 2,
  dataTransferOutPerGb: 5,
} as const;

export type VmSize = keyof typeof RATE_CARD.iaas;

export interface WorkloadInput {
  users: number;
  trafficCurve: number[];
  storageGb: number;
  dataOutGb: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
  vmSize?: VmSize;
}
