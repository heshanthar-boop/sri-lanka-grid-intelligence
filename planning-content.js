// Source-backed context and explicitly labelled engineering interpretation.
// This content is not an official forecast, operating instruction or connection approval.
(function(root,factory){
  'use strict';
  if(typeof module==='object'&&module.exports)module.exports=factory();
  else root.SLGIPlanningContent=factory();
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  return {
    reviewedOn:'2026-11-29',
    sources:[
      {
        id:'sri-guideline',
        title:'PUCSL rooftop PV and prosumer BESS interconnection guideline',
        url:'https://www.pucsl.gov.lk/wp-content/uploads/2026/08/Guidelines-on-Interconnection-and-Operation-of-RTSPV-and-BESS-for-DLs-and-Prosumers-1.pdf',
        date:'2026-08',
        status:'Published third-edition guideline; rooftop PV and BESS at prosumer premises',
        summary:'The guideline addresses distribution clearance, written permission for parallel operation, operating conditions and publication of local hosting information. Its prosumer scope must not be treated as universal permission for utility-scale storage or ground-mounted solar.'
      },
      {
        id:'sri-review',
        title:'PUCSL recommendations on the interim LTPSDP',
        url:'https://www.pucsl.gov.lk/wp-content/uploads/2026/09/4-Letter-to-NSO-09-09-2026-PUCSL-Recommendations-for-Interim-Report-of-LTPSDP.pdf',
        date:'2026-09-09',
        status:'Regulator recommendations; not proof of completed projects',
        summary:'The review requests stronger contingency, storage-location and curtailment analysis, alongside control-system and infrastructure improvements. A recommendation or procurement schedule is not an audited record of connected, available equipment.'
      },
      {
        id:'sri-interim',
        title:'NSO revised interim LTPSDP 2027–2046 submission',
        url:'https://www.pucsl.gov.lk/wp-content/uploads/2026/10/Letter-from-NSO-to-MOE-02-10-2026-Interim-Report-of-LTPSDP-2027-2046.pdf',
        date:'2026-10-02',
        status:'Submitted for Ministry/Cabinet review; subsequent approval not verified',
        summary:'This is a revised planning submission. Its projects and future operating assumptions must be distinguished from an approved connection agreement, a commissioned fleet and a measured day of operation.'
      },
      {
        id:'sa-flex',
        title:'SA Power Networks: flexible exports rollout',
        url:'https://www.sapowernetworks.com.au/data/322722/flexible-exports-offered-to-all-customers-in-south-australia/',
        date:'2025-06-17',
        status:'Operator service and rollout report',
        summary:'The operator reports strong customer uptake of exports that vary with local network conditions. Some locations can have little or no export capacity. Published Australian service limits are not Sri Lankan connection allowances.'
      },
      {
        id:'ca-storage',
        title:'CAISO DMM: 2025 Special Report on Battery Storage',
        url:'https://www.caiso.com/documents/2025-special-report-on-battery-storage-oct-28-2026.pdf',
        date:'2026-10-28',
        status:'Operator market-monitoring report covering 2025',
        summary:'Batteries charge during solar-rich hours and supply late-afternoon and evening demand. The report also describes limited-duration availability during sustained tight conditions. California market returns are not a Sri Lankan revenue forecast.'
      },
      {
        id:'gb-stability',
        title:'NESO: first grid-forming battery and Stability Pathfinder assets',
        url:'https://www.neso.energy/great-britains-first-grid-forming-battery-connects-scotland',
        date:'2025-03-11',
        status:'Operator announcement of initial operating assets',
        summary:'The programme procures stability from grid-forming batteries and synchronous condensers. Its published savings are a programme estimate over contracts, not a measured Sri Lankan benefit or a generic battery investment return.'
      },
      {
        id:'ie-services',
        title:'EirGrid/SONI: Shaping Our Electricity Future roadmap v1.1',
        url:'https://www.eirgrid.ie/sites/default/files/publications/Shaping-Our-Electricity-Future-Roadmap_Version-1.1_07.23.pdf',
        date:'2023-07',
        status:'Historical operator roadmap and reported operational progress',
        summary:'Monitored trials, operational tools and system services supported increases in the historical non-synchronous operating envelope. That envelope is system-specific; it is not Sri Lanka’s safe solar percentage or annual renewable target.'
      },
      {
        id:'eu-voltage',
        title:'ENTSO-E: final investigation of the 28 April 2025 Iberian blackout',
        url:'https://www.entsoe.eu/publications/blackout/28-april-2025-iberian-blackout/',
        date:'2026-03-20',
        status:'Final expert investigation of a specific disturbance',
        summary:'The investigation identifies interacting voltage/reactive-control, oscillation and generation-disconnection factors. Its findings do not support attributing that event, or a Sri Lankan event, to solar penetration alone.'
      }
    ],
    developers:{
      bess:{
        title:'BESS developers',
        subtitle:'Engineering interpretation · choose the service, then the battery',
        need:'Useful storage matches a defined location, power requirement, energy duration and recharge opportunity. The national curve can suggest periods to investigate; it cannot establish an approved BESS size or a bankable service contract.',
        immediate:[
          'Define the job: energy shifting, fast frequency response, voltage support, system strength or backup. Identify the buyer and measurable performance obligation.',
          'Obtain point-of-connection import/export conditions and applicable studies. The prosumer guideline covers its stated scope; utility-scale projects need applicable licensing/exemption, connection and operating authorisations.',
          'Confirm permitted charging/export periods and monitoring/control requirements. Specify usable MWh, MW, reserve SOC, response time, efficiency, degradation and availability. Test a full evening duty and the next charging opportunity before selecting duration.'
        ],
        next:[
          'Validate plant and controller models with the operator and perform agreed commissioning tests. A grid-forming product label alone does not demonstrate a stable connection.',
          'Stack services only when the same power and stored energy have not been committed twice. Record which obligation takes priority during a constraint or disturbance.',
          'Use lifecycle costs, losses, augmentation, outages and contract limits in the business case. Keep energy-cost displacement separate from total project or system savings.'
        ],
        future:[
          'Reassess the required duration against several demand, renewable, dry-hydro and outage scenarios. Extended shortages may need resources beyond short-duration storage.',
          'Prepare for operator-approved stability and flexibility services where procurement rules develop. Treat future market access and payment as conditional.'
        ],
        evidence:[
          'Written import/export agreement, POI studies and connection conditions.',
          'Time-aligned charge, discharge, SOC, availability and service-response records.',
          'Validated controller models, tests and equipment capability limits.',
          'Usable-energy warranty, degradation assumptions and lifecycle cost inputs.'
        ],
        risks:[
          'A battery can reach its minimum SOC or lack room to charge when the grid needs it. Rated MW alone does not measure sustained support.',
          'A single-day energy model cannot validate fault response, voltage stability, protection coordination, N-1 security or guaranteed revenue.'
        ],
        sourceIds:['sri-review','sri-guideline','sri-interim','ca-storage','gb-stability']
      },
      rooftop:{
        title:'Rooftop solar developers',
        subtitle:'Engineering interpretation · match customer demand and the local connection',
        need:'Assess the customer’s daytime demand, voltage conditions and written export arrangements before selecting capacity. Local feeder and transformer constraints determine connection feasibility; a national solar share cannot provide a safe site allowance.',
        immediate:[
          'Obtain applicable distribution clearance and written permission before parallel operation. Confirm the scheme, meter boundary, export limit and operating conditions.',
          'Measure customer load and relevant voltage conditions. Compare self-consumption, approved exports and a range of restricted-export scenarios before proposing PV or storage.',
          'Verify inverter compliance, phase allocation, protection and communications. Investigate trips against approved settings and site measurements; do not raise protection thresholds simply to stop trips.'
        ],
        next:[
          'Design for flexible demand such as appropriately controlled EV charging, cooling or pumping where the customer’s process and network allow it.',
          'Where the utility offers dynamic export, use supported controls, reliable communications and the agreed failure fallback. Flexible export is a conditional service, not unlimited export.',
          'Retain meter, inverter availability, setpoint and resource records. Separate a network export restriction from weather, equipment faults and customer consumption.'
        ],
        future:[
          'Evaluate aggregation or virtual-power-plant participation when metering, settlement, operator access and customer protections are available.',
          'Stage upgrades as load and studied network capacity change. Recheck replacement inverters and additional batteries against current connection terms.'
        ],
        evidence:[
          'Utility clearance, approved export terms and the applicable prosumer scheme.',
          'Customer interval load, generation and bidirectional revenue-meter data.',
          'Voltage, phase, inverter event and export-limit records.',
          'Equipment certifications, commissioning results and communications fallback tests.'
        ],
        risks:[
          'A larger array can increase restricted exports without increasing useful delivered energy. Self-consumption and export value depend on the actual site.',
          'Australian dynamic-export limits and commercial outcomes cannot be copied into Sri Lankan connection or investment assumptions.'
        ],
        sourceIds:['sri-guideline','sri-review','sa-flex']
      },
      ground:{
        title:'Ground-mounted solar developers',
        subtitle:'Engineering interpretation · develop deliverable output at the right grid location',
        need:'Compare candidate connection points, export constraints and the timing of useful delivery. Additional solar, storage and network works should be assessed as alternatives and combinations; this workspace does not establish a safe additional national MW cap.',
        immediate:[
          'Secure POI-specific network and connection studies. Identify firm or non-firm export conditions, reactive capability, ride-through, ramp and telemetry obligations.',
          'Record irradiance, available-power estimates, plant-controller commands, inverter availability and metered export on a common clock. A low-output curve alone does not quantify curtailment.',
          'Compare siting and plant designs using several resource years and explicit export constraints. Obtain written commercial treatment of restrictions before claiming financeable production.'
        ],
        next:[
          'Implement tested plant-level active and reactive control and maintain the models and telemetry required by the operator.',
          'Evaluate co-located BESS against the actual restriction window, permitted charging, evening requirements and contracted services. There is no universal PV-to-battery ratio.',
          'Coordinate the project schedule with required corridors, substations and control-system upgrades; distinguish announced works from completed, available infrastructure.'
        ],
        future:[
          'Reassess hybrid resources, storage duration and grid-support services as demand and the network develop. Study correlated weather and dry-hydro conditions.',
          'Stage expansion or repowering using updated network studies and connection terms. A future demand-growth scenario is not permission to increase exports today.'
        ],
        evidence:[
          'POI studies, connection agreement and firm/non-firm operating limits.',
          'Quality-controlled resource, availability, PPC command and meter records.',
          'Multi-year production and restriction scenarios with explicit assumptions.',
          'Network delivery dependencies, controller models and commissioning evidence.'
        ],
        risks:[
          'National energy headroom can coexist with a local voltage, thermal or stability constraint. A BESS at another location may not relieve the project’s constraint.',
          'A few archived days cannot calibrate an investment P50/P90 forecast or prove the energy available during an instructed restriction.'
        ],
        sourceIds:['sri-review','sri-interim','ca-storage','ie-services','eu-voltage']
      }
    },
    gridActions:[
      {
        horizon:'Now',title:'Publish usable local connection information',
        why:'Developers need to know where proposed generation or storage meets a real network constraint.',
        measure:'Track feeder/transformer data coverage, dated hosting studies, connection queues and the reason for each restriction.',
        benefit:'Better siting and fewer avoidable connection redesigns are possible when applicants see consistent local evidence.',
        dependency:'Distribution models, measurements, a maintained capacity register and clear written connection terms.',
        sourceIds:['sri-guideline','sri-review']
      },
      {
        horizon:'Now',title:'Make forecasts and curtailment records traceable',
        why:'A reduction can reflect resource changes, plant availability, a local constraint or a system instruction.',
        measure:'Record forecast error, missing telemetry, restriction reason, setpoint, available-power evidence and actual export on aligned clocks.',
        benefit:'Improved operational visibility supports more defensible scheduling and investigation; no saving is assumed here.',
        dependency:'Quality-controlled renewable telemetry, forecasting, operator logs and defined data responsibilities.',
        sourceIds:['sri-review','sri-interim']
      },
      {
        horizon:'Now',title:'Recheck credible contingencies and reserve needs',
        why:'Security requirements depend on the operating fleet, largest credible loss, resource conditions and demand.',
        measure:'Study relevant unit outages, dry hydro, forecast errors, reserve delivery and sustained energy shortages.',
        benefit:'A tested reserve plan can address risks that a smooth daily energy curve does not reveal.',
        dependency:'Validated generation, outage and network models; operator-approved adequacy and dynamic studies.',
        sourceIds:['sri-review','sri-interim','ca-storage']
      },
      {
        horizon:'Now',title:'Verify voltage control and plant behaviour',
        why:'Energy balance does not demonstrate acceptable voltage, system strength or response to disturbances.',
        measure:'Validate reactive capability, controller models, ride-through and protection coordination; improve disturbance recording and restoration exercises.',
        benefit:'These actions target failure mechanisms and recovery capability; outage probabilities are not calculated by this app.',
        dependency:'Site tests, network/EMT studies where appropriate, PMU or disturbance records and approved operating procedures.',
        sourceIds:['sri-review','gb-stability','eu-voltage']
      },
      {
        horizon:'1–3 years',title:'Procure storage and stability by the required service',
        why:'Energy shifting, fast response and voltage/system-strength support have different location and capability requirements.',
        measure:'Specify and test MW, usable MWh, response, SOC headroom, duration, availability and recharge conditions for each contract.',
        benefit:'Service-specific procurement can avoid buying capacity that does not meet the identified need.',
        dependency:'Transparent service definitions, validated performance, grid studies and rules preventing double commitment.',
        sourceIds:['sri-review','sri-interim','ca-storage','gb-stability','ie-services']
      },
      {
        horizon:'1–3 years',title:'Pilot flexible demand and export envelopes',
        why:'Shifting feasible demand toward renewable-rich periods and varying permitted exports can help use constrained assets.',
        measure:'Measure delivered load shifts, customer disruption, feeder limits, communications availability and export-fallback performance.',
        benefit:'A pilot can identify useful flexibility before wider investment; results depend on the local network and customers.',
        dependency:'Customer agreements, suitable tariffs or contracts, controllable equipment, measurements and utility-issued limits.',
        sourceIds:['sri-interim','sri-guideline','sa-flex']
      },
      {
        horizon:'1–3 years',title:'Deliver the limiting network and control upgrades',
        why:'More generation or batteries cannot bypass an overloaded corridor, weak connection or unreliable control path.',
        measure:'Track constrained-transfer capability, substation readiness, equipment condition, telemetry availability and cyber-security testing.',
        benefit:'Removing a demonstrated bottleneck can improve usable transfer and operational control; the benefit needs a project appraisal.',
        dependency:'Prioritised network studies, delivery schedules, asset condition data and secure interoperable SCADA/EMS communications.',
        sourceIds:['sri-review','sri-interim','eu-voltage']
      },
      {
        horizon:'3–7 years',title:'Update the least-cost portfolio and security envelope',
        why:'Demand, weather, fuel, technology costs and project delivery will not follow one certain trajectory.',
        measure:'Compare multiple weather/outage/demand years and total lifecycle costs; validate proposed operating-envelope changes through studies and monitored trials.',
        benefit:'A diversified, staged plan can be adapted as evidence changes. No foreign limit or energy-cost proxy establishes the optimum Sri Lankan portfolio.',
        dependency:'Reviewed plans, transparent assumptions, coordinated generation/transmission/distribution delivery and independent engineering review.',
        sourceIds:['sri-interim','sri-review','ie-services','gb-stability']
      }
    ],
    cases:[
      {
        place:'South Australia',title:'Flexible rooftop exports',
        observed:'SA Power Networks reports a service that changes permitted exports with local network conditions, with some locations having little or no export capacity.',
        transfer:'Engineering interpretation: pilot utility-issued export envelopes on measured Sri Lankan feeders, with compatible controls, communications and agreed failure fallback.',
        caveat:'The Australian service ceiling is not a Sri Lankan safe connection limit or a guarantee of export energy.',
        sourceIds:['sa-flex']
      },
      {
        place:'California',title:'Storage for the solar-to-evening transition',
        observed:'CAISO’s 2025 review describes batteries charging in solar-rich hours and serving later demand, alongside limits during consecutive tight hours.',
        transfer:'Engineering interpretation: size Sri Lankan MW, usable MWh and reserve SOC together, including the next opportunity to recharge.',
        caveat:'Different interconnections, markets and resource-adequacy rules mean California returns and duration choices cannot be transferred directly.',
        sourceIds:['ca-storage']
      },
      {
        place:'Great Britain',title:'Pay for stability capability',
        observed:'NESO reported initial Stability Pathfinder assets entering operation, including grid-forming battery capability and synchronous-condenser projects.',
        transfer:'Engineering interpretation: procure locally studied stability services separately from energy, with validated models and tests.',
        caveat:'Condensers do not shift energy; grid-forming labels do not certify system stability. Published programme savings are estimates for Great Britain.',
        sourceIds:['gb-stability']
      },
      {
        place:'Ireland',title:'Expand operating envelopes through evidence',
        observed:'EirGrid/SONI report a historical increase in their non-synchronous operating limit after trials, supported by operational tools and system services.',
        transfer:'Engineering interpretation: validate a Sri Lankan security envelope and expand it only through agreed studies, performance verification and monitored operation.',
        caveat:'An Irish instantaneous limit is not a Sri Lankan solar cap or annual renewable-energy target.',
        sourceIds:['ie-services']
      },
      {
        place:'Spain and Portugal',title:'Study voltage security as well as MW balance',
        observed:'The final ENTSO-E investigation of the April 2025 blackout describes interacting voltage/reactive-control, oscillation and disconnection factors.',
        transfer:'Engineering interpretation: strengthen Sri Lankan plant-model validation, reactive capability visibility, disturbance recording and restoration coordination.',
        caveat:'The event does not prove a single solar-penetration cause, and quarter-hour national MW readings cannot calculate blackout probability.',
        sourceIds:['eu-voltage']
      }
    ],
    reviewLenses:[
      {title:'Generation adequacy',question:'Can dependable resources cover demand during dry hydro, outages and weak renewable periods?',dataNeeded:'Multi-year demand/weather, water constraints, unit outages, dependable capacity and reserve criteria.'},
      {title:'Frequency and reserves',question:'Will the system arrest and recover from the largest credible loss?',dataNeeded:'Operating inertia, contingencies, governor/inverter response, load response and validated dynamic models.'},
      {title:'Voltage and system strength',question:'Are voltage control, reactive reserves and inverter interactions acceptable?',dataNeeded:'Network impedances, fault levels, reactive capability, controller models and RMS/EMT studies as required.'},
      {title:'Distribution hosting',question:'What can this specific feeder and transformer accept under credible operating conditions?',dataNeeded:'Topology, conductor/transformer ratings, load, voltage, phase imbalance, existing connections and protection settings.'},
      {title:'Protection and plant controls',question:'Will plant controllers and protection behave correctly through disturbances and communication loss?',dataNeeded:'Approved settings, fault studies, ride-through capability, control models, event records and commissioning results.'},
      {title:'Storage capability and lifecycle',question:'Does usable energy and headroom remain sufficient throughout the contracted duty?',dataNeeded:'MW/MWh, SOC limits, efficiencies, degradation, availability, recharge windows and service-priority rules.'},
      {title:'Hydro and flexible resources',question:'Can flexibility be delivered without assuming water or process capability that is unavailable?',dataNeeded:'Reservoir/flow/head conditions, machine limits, water obligations, customer process limits and operating schedules.'},
      {title:'Forecasts and uncertainty',question:'Do the conclusions survive forecast error and different weather/demand years?',dataNeeded:'Quality-controlled history, forecast residuals, correlated resource scenarios and sensitivity assumptions.'},
      {title:'Dispatch and total system cost',question:'Are energy, reserves, losses and investments compared on a consistent cost boundary?',dataNeeded:'Marginal operating costs, start/minimum-load constraints, capital/lifecycle costs, network works and service commitments.'},
      {title:'Operations, cyber security and restoration',question:'Can operators observe, control, defend and restore the system when equipment or communications fail?',dataNeeded:'SCADA/EMS availability, secure communications, access controls, disturbance records, defence plans and restoration tests.'}
    ]
  };
});
