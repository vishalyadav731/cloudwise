import { RATE_CARD, SYSTEM_PARAMS, VmSize, WorkloadInput } from "../config/abesCloud";

export function instancesNeeded(rps: number, capacityRps: number): number {
  const effectiveCapacity = capacityRps * SYSTEM_PARAMS.targetUtilisation;
  const needed = Math.ceil(rps / effectiveCapacity);
  return Math.max(SYSTEM_PARAMS.minInstances, needed);
}

export function simulateElasticity(trafficCurve: number[], capacityRps: number, pricePerHour: number) {
  const peakRps = Math.max(...trafficCurve);
  const fixedPeakInstances = instancesNeeded(peakRps, capacityRps);

  let elasticInstanceHours = 0;
  const slaBreachHours: number[] = [];

  const hourly = trafficCurve.map((rps, hour) => {
    const needed = instancesNeeded(rps, capacityRps);
    const running = hour === 0 ? needed : instancesNeeded(trafficCurve[hour - 1], capacityRps);

    const isSlaBreach = running < needed;
    if (isSlaBreach) slaBreachHours.push(hour);

    elasticInstanceHours += needed;
    return { hour, rps, needed, running, fixedPeak: fixedPeakInstances, isSlaBreach };
  });

  const fixedDailyInstanceHours = fixedPeakInstances * SYSTEM_PARAMS.hoursPerDay;
  const overProvisionWastePct =
    fixedDailyInstanceHours > 0
      ? Number((((fixedDailyInstanceHours - elasticInstanceHours) / fixedDailyInstanceHours) * 100).toFixed(2))
      : 0;

  const monthlyElasticCompute = elasticInstanceHours * 30 * pricePerHour;
  const monthlyFixedCompute = fixedDailyInstanceHours * 30 * pricePerHour;
  const moneySavedByScaling = monthlyFixedCompute - monthlyElasticCompute;

  return {
    hourly,
    peakRps,
    fixedPeakInstances,
    overProvisionWastePct,
    monthlyElasticCompute,
    monthlyFixedCompute,
    moneySavedByScaling,
    slaBreachHours,
  };
}

export function recommendModels(input: WorkloadInput) {
  let serviceModel: "IaaS" | "PaaS" | "SaaS" = "PaaS";
  let serviceReason = "";

  if (input.needsOsControl) {
    serviceModel = "IaaS";
    serviceReason = "You require OS-level control, so IaaS is recommended for full infrastructure access.";
  } else if (input.users > 0 && input.users <= 50 && Math.max(...input.trafficCurve) < 50) {
    serviceModel = "SaaS";
    serviceReason = "Small user base and light traffic make SaaS the simplest, zero-ops option.";
  } else {
    serviceModel = "PaaS";
    serviceReason = "No OS-level control is needed; PaaS minimizes management overhead while scaling elastically.";
  }

  let deploymentModel: "Public" | "Private" | "Hybrid" | "Community" = "Public";
  let deploymentReason = "";

  if (input.dataOnCampus && Math.max(...input.trafficCurve) > 300) {
    deploymentModel = "Hybrid";
    deploymentReason = "Data must stay on campus, while high traffic peaks benefit from bursting to public cloud.";
  } else if (input.dataOnCampus) {
    deploymentModel = "Private";
    deploymentReason = "Strict requirement to keep data on campus dictates a Private cloud deployment.";
  } else {
    deploymentModel = "Public";
    deploymentReason = "No on-campus residency constraint; Public cloud offers the lowest cost and highest elasticity.";
  }

  return { serviceModel, serviceReason, deploymentModel, deploymentReason };
}

export function calculateEstimate(input: WorkloadInput) {
  const vmSize: VmSize = input.vmSize || "medium";
  const vm = RATE_CARD.iaas[vmSize];

  const storageCost = input.storageGb * RATE_CARD.storagePerGbMonth;
  const transferCost = input.dataOutGb * RATE_CARD.dataTransferOutPerGb;

  const iaasSim = simulateElasticity(input.trafficCurve, vm.capacityRps, vm.pricePerHour);
  const paasSim = simulateElasticity(input.trafficCurve, RATE_CARD.paas.capacityRps, RATE_CARD.paas.pricePerHour);

  const reservedHourlyRate = vm.pricePerHour * (1 - RATE_CARD.reservedDiscount);
  const reservedCompute = iaasSim.fixedPeakInstances * SYSTEM_PARAMS.hoursPerMonth * reservedHourlyRate;

  const onPremServers = instancesNeeded(Math.max(...input.trafficCurve), RATE_CARD.onPremise.capacityRps);
  const onPremCompute =
    onPremServers *
    (RATE_CARD.onPremise.capexOneTime / RATE_CARD.onPremise.amortizeMonths +
      RATE_CARD.onPremise.monthlyPowerAndUpkeep);

  const saasCompute = input.users * RATE_CARD.saas.pricePerUserPerMonth;

  return {
    recommendation: recommendModels(input),
    monthlyComparison: {
      onDemandIaas: {
        label: `On-Demand ${vm.name}`,
        compute: iaasSim.monthlyElasticCompute,
        storage: storageCost,
        transfer: transferCost,
        total: iaasSim.monthlyElasticCompute + storageCost + transferCost,
      },
      reservedIaas: {
        label: `Reserved ${vm.name} (40% off, 720h)`,
        compute: reservedCompute,
        storage: storageCost,
        transfer: transferCost,
        total: reservedCompute + storageCost + transferCost,
      },
      paas: {
        label: RATE_CARD.paas.name,
        compute: paasSim.monthlyElasticCompute,
        storage: storageCost,
        transfer: transferCost,
        total: paasSim.monthlyElasticCompute + storageCost + transferCost,
      },
      saas: {
        label: RATE_CARD.saas.name,
        compute: saasCompute,
        storage: storageCost,
        transfer: transferCost,
        total: saasCompute + storageCost + transferCost,
      },
      onPremise: {
        label: `${RATE_CARD.onPremise.name} (x${onPremServers})`,
        compute: Number(onPremCompute.toFixed(2)),
        storage: storageCost,
        transfer: transferCost,
        total: Number((onPremCompute + storageCost + transferCost).toFixed(2)),
      },
    },
    elasticity: {
      iaas: iaasSim,
      paas: paasSim,
    },
  };
}
