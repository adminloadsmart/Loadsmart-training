/* Demo data. Today is fixed so day counts are stable. */
const TODAY = '2026-12-06';
const MEMBERS = [
  {id:'mohit', name:'Mohit Raj', ini:'MR', role:'Accounts Payable'},
  {id:'arun', name:'Arun Kumar', ini:'AK', role:'Accounts Payable'},
  {id:'sneha', name:'Sneha Gill', ini:'SG', role:'Accounts Payable'}
];
const SUPER = {id:'super', name:'Super Admin', ini:'SA', role:'Super Admin'};

function carrier(name, type, panCat, opts){
  return Object.assign({name, type, panCat, pan:'ABCDE1234F', aadhaarLinked:true, declaration:false,
    phone:'98140 21456', bank:{bank:'HDFC Bank', last4:'0142', ifsc:'HDFC0001234', holder:name}}, opts||{});
}
const DOCS_CLEAN = [
  {id:'d1', name:'Loading slip', kind:'doc', by:'Tracking', on:'2026-11-12'},
  {id:'d2', name:'Goods invoice INV-4471', kind:'doc', by:'Tracking', on:'2026-11-12'},
  {id:'d3', name:'E-way bill 3410 9921 4477', kind:'doc', by:'Tracking', on:'2026-11-12'},
  {id:'d4', name:'Signed LR', kind:'doc', by:'Tracking', on:'2026-11-12'},
  {id:'d5', name:'Weighing slip', kind:'doc', by:'Tracking', on:'2026-11-12'},
  {id:'d6', name:'Loaded truck photos (2)', kind:'img', by:'Driver app', on:'2026-11-12'},
  {id:'d7', name:'POD image, front and back', kind:'img', by:'Tracking', on:'2026-11-15'}
];
const DOCS_ISSUE = DOCS_CLEAN.concat([
  {id:'d8', name:'Damage photos (3)', kind:'dmg', by:'Tracking', on:'2026-11-15'}
]);

function L(o){
  return Object.assign({
    claimedBy:null, outcome:'clean', issue:null, ar:null, originalPodShipper:false,
    charges:[], deductions:[], requests:[], calls:[], activity:[],
    pod:{method:null, courier:'', awb:'', expected:'', receivedOn:'', lost:null, note:''},
    docs:DOCS_CLEAN
  }, o);
}

const LOADS = [
  // New loads (unclaimed)
  L({id:'LD-260512', lr:'LR-10701', shipper:'Greenline Plastics', from:'Pune', to:'Chennai', podAt:'2026-12-04',
    carrier:carrier('Sai Ram Roadlines','Broker','Firm'), driver:{name:'Ramesh Pawar', phone:'98220 41873'},
    freight:48000, advance:43200, charges:[{head:'Unloading', amount:1200, mode:'with_balance'}],
    activity:[{t:'POD image uploaded by Tracking', by:'Tracking', at:'2026-12-04 18:20'}]}),
  L({id:'LD-260515', lr:'LR-10704', shipper:'Crescent Papers', from:'Kotputli', to:'Delhi', podAt:'2026-12-05',
    carrier:carrier('Northline Roadways','Fleet owner','Individual'), driver:{name:'Gurpreet Singh', phone:'98762 33019'},
    freight:22400, advance:20160, outcome:'issue', issue:'Shortage of 6 bags noted at unloading', docs:DOCS_ISSUE,
    ar:{shipperPaid:false},
    activity:[{t:'POD image uploaded, delivered with issues', by:'Tracking', at:'2026-12-05 11:05'}]}),
  L({id:'LD-260509', lr:'LR-10698', shipper:'Meridian Foods', from:'Mundra', to:'Jaipur', podAt:'2026-12-03',
    carrier:carrier('Waypoint Logistics','Broker','Company'), driver:{name:'Salim Khan', phone:'99280 11547'},
    freight:54230, advance:48807, raceClaim:'arun',
    activity:[{t:'POD image uploaded by Tracking', by:'Tracking', at:'2026-12-03 09:40'}]}),

  // Mohit's loads
  L({id:'LD-260488', lr:'LR-10671', shipper:'Harmilap Steel', from:'Ludhiana', to:'Ahmedabad', podAt:'2026-12-02', claimedBy:'mohit',
    carrier:carrier('Jai Mata Di Transport','Fleet owner','Individual'), driver:{name:'Baljit Singh', phone:'98155 70921'},
    freight:61800, advance:55620,
    activity:[{t:'POD image uploaded by Tracking', by:'Tracking', at:'2026-12-02 16:10'},{t:'Claimed', by:'Mohit Raj', at:'2026-12-03 10:02'}]}),
  L({id:'LD-260497', lr:'LR-10688', shipper:'Meridian Foods', from:'Mundra', to:'Ajmer', podAt:'2026-12-04', claimedBy:'mohit',
    carrier:carrier('Marwar Road Carriers','Broker','Company'), driver:{name:'Bhanwar Lal', phone:'94141 27788'},
    freight:39600, advance:35640, outcome:'issue', issue:'One pallet damaged at unloading', docs:DOCS_ISSUE, ar:{shipperPaid:false},
    activity:[{t:'POD image uploaded, delivered with issues', by:'Tracking', at:'2026-12-04 15:30'},{t:'Claimed', by:'Mohit Raj', at:'2026-12-05 09:45'}]}),
  L({id:'LD-260470', lr:'LR-10655', shipper:'Sundram Buildwell', from:'Mohali', to:'Gurugram', podAt:'2026-11-22', claimedBy:'mohit',
    carrier:carrier('Meharban Carriers','Broker','Company'), driver:{name:'Amrik Singh', phone:'98144 55667'},
    freight:25700, advance:23130, charges:[{head:'Loading', amount:1200, mode:'paid'},{head:'Unloading', amount:1800, mode:'with_balance'}],
    pod:{method:'courier', courier:'DTDC', awb:'D71124509', expected:'2026-12-09', receivedOn:'', lost:null, note:''},
    calls:[{id:'c1', who:'Driver', name:'Amrik Singh', phone:'98144 55667', outcome:'Picked up', note:'Sent the POD by DTDC from Gurugram today, shared the AWB on WhatsApp.', at:'2026-11-27 12:15', by:'mohit'}],
    activity:[{t:'Claimed', by:'Mohit Raj', at:'2026-11-23 09:30'},{t:'POD coming by courier, DTDC D71124509, expected 9 Dec', by:'Mohit Raj', at:'2026-11-27 12:20'}]}),
  L({id:'LD-260449', lr:'LR-10662', shipper:'Meridian Foods', from:'Kandla', to:'Indore', podAt:'2026-11-08', claimedBy:'mohit',
    carrier:carrier('Meridian Freight Partners','Broker','Firm',{aadhaarLinked:false}), driver:{name:'Vijay Yadav', phone:'97821 64410'},
    freight:57783, advance:52000,
    pod:{method:'driver', courier:'', awb:'', expected:'2026-12-01', receivedOn:'', lost:null, note:''},
    calls:[{id:'c2', who:'Driver', name:'Vijay Yadav', phone:'97821 64410', outcome:'Did not pick up', note:'', at:'2026-12-04 17:40', by:'mohit'},
           {id:'c3', who:'Driver', name:'Vijay Yadav', phone:'97821 64410', outcome:'Picked up', note:'Bringing the POD himself on his next trip to Mohali, around 1 Dec.', at:'2026-11-18 11:00', by:'mohit'}],
    activity:[{t:'Claimed', by:'Mohit Raj', at:'2026-11-09 10:00'},{t:'Driver bringing the POD, expected 1 Dec', by:'Mohit Raj', at:'2026-11-18 11:05'}]}),
  L({id:'LD-260438', lr:'LR-10652', shipper:'Crescent Papers', from:'Surat', to:'Vadodara', podAt:'2026-11-15', claimedBy:'mohit',
    carrier:carrier('Waypoint Logistics','Broker','HUF',{declaration:true}), driver:{name:'Hitesh Patel', phone:'98250 77341'},
    freight:29172, advance:0,
    pod:{method:'courier', courier:'Blue Dart', awb:'BD55120873', expected:'2026-11-18', receivedOn:'2026-11-17', lost:null, note:''},
    activity:[{t:'Claimed', by:'Mohit Raj', at:'2026-11-15 15:00'},{t:'Original POD received on 17 Nov', by:'Mohit Raj', at:'2026-11-17 16:40'}]}),
  L({id:'LD-260421', lr:'LR-10635', shipper:'Crescent Papers', from:'Kotputli', to:'Delhi', podAt:'2026-11-16', claimedBy:'mohit',
    carrier:carrier('Northline Roadways','Fleet owner','Individual'), driver:{name:'Gurpreet Singh', phone:'98762 33019'},
    freight:24500, advance:22050, outcome:'issue', issue:'Two cartons damaged at unloading', docs:DOCS_ISSUE, originalPodShipper:true,
    ar:{shipperPaid:false},
    pod:{method:'driver', courier:'', awb:'', expected:'2026-11-25', receivedOn:'2026-11-24', lost:null, note:''},
    activity:[{t:'Claimed', by:'Mohit Raj', at:'2026-11-17 10:00'},{t:'Original POD received on 24 Nov',by:'Mohit Raj', at:'2026-11-24 13:00'},{t:'Receivables notified to courier the POD to the shipper', by:'System', at:'2026-11-24 13:00'}]}),
  L({id:'LD-260402', lr:'LR-10610', shipper:'Greenline Plastics', from:'Pune', to:'Hyderabad', podAt:'2026-11-10', claimedBy:'mohit',
    carrier:carrier('Deccan Haulers','Fleet owner','Individual'), driver:{name:'Anil Reddy', phone:'99490 12873'},
    freight:38400, advance:34560, outcome:'issue', issue:'Shortage of 40 kg noted at unloading', docs:DOCS_ISSUE,
    ar:{shipperPaid:true, paidOn:'2026-12-02', utr:'HDFCN52026120211'},
    deductions:[{id:'x1', amount:2500, reason:'Shortage deduction agreed with the shipper', source:'CS'}],
    pod:{method:'courier', courier:'Professional Couriers', awb:'PC88421', expected:'2026-11-20', receivedOn:'2026-11-19', lost:null, note:''},
    activity:[{t:'Claimed', by:'Mohit Raj', at:'2026-11-11 09:20'},{t:'Original POD received on 19 Nov', by:'Mohit Raj', at:'2026-11-19 15:30'},{t:'Shipper payment recorded by Receivables, CS deduction ₹2,500 carried over', by:'System', at:'2026-12-02 12:10'}]}),
  L({id:'LD-260430', lr:'LR-10640', shipper:'Harmilap Steel', from:'Mandi Gobindgarh', to:'Jaipur', podAt:'2026-11-12', claimedBy:'mohit',
    carrier:carrier('Royal Golden Roadways','Broker','Company'), driver:{name:'Harjinder Singh', phone:'98880 31002'},
    freight:33600, advance:30240,
    pod:{method:'courier', courier:'DTDC', awb:'D70981133', expected:'2026-11-20', receivedOn:'', lost:{by:'Courier', on:'2026-11-28', note:'DTDC confirmed the packet is untraceable.'}, note:''},
    activity:[{t:'Claimed', by:'Mohit Raj', at:'2026-11-13 10:00'},{t:'Marked lost by courier', by:'Mohit Raj', at:'2026-11-28 14:00'}]}),
  L({id:'LD-260395', lr:'LR-10603', shipper:'Sundram Buildwell', from:'Mohali', to:'Noida', podAt:'2026-11-05', claimedBy:'mohit',
    carrier:carrier('Meharban Carriers','Broker','Company'), driver:{name:'Kulwant Singh', phone:'98159 22018'},
    freight:27900, advance:25110,
    pod:{method:'driver', courier:'', awb:'', expected:'2026-11-20', receivedOn:'2026-11-18', lost:null, note:''},
    requests:[{id:'BR-1031', gross:2790, raisedOn:'2026-12-04', raisedBy:'mohit', status:'pending', payments:[]}],
    activity:[{t:'Original POD received on 18 Nov', by:'Mohit Raj', at:'2026-11-18 12:00'},{t:'Balance request BR-1031 raised for ₹2,790', by:'Mohit Raj', at:'2026-12-04 11:00'}]}),
  L({id:'LD-260380', lr:'LR-10590', shipper:'Meridian Foods', from:'Mundra', to:'Udaipur', podAt:'2026-11-02', claimedBy:'mohit',
    carrier:carrier('Sai Ram Roadlines','Broker','Firm'), driver:{name:'Prakash Jat', phone:'94140 66721'},
    freight:41000, advance:36900,
    deductions:[{id:'x2', amount:1500, reason:'Late reporting', source:'AP'}],
    pod:{method:'courier', courier:'DTDC', awb:'D70411209', expected:'2026-11-12', receivedOn:'2026-11-11', lost:null, note:''},
    requests:[{id:'BR-1024', gross:2600, raisedOn:'2026-11-30', raisedBy:'mohit', status:'rejected', decidedOn:'2026-12-01', reason:'Late reporting deduction has no CS note. Remove it or attach the call record with the broker, then resubmit.', payments:[]}],
    activity:[{t:'Balance request BR-1024 raised for ₹2,600', by:'Mohit Raj', at:'2026-11-30 10:00'},{t:'BR-1024 rejected', by:'Super Admin', at:'2026-12-01 18:30'}]}),
  L({id:'LD-260371', lr:'LR-10582', shipper:'Greenline Plastics', from:'Pune', to:'Bengaluru', podAt:'2026-10-30', claimedBy:'mohit',
    carrier:carrier('Deccan Haulers','Fleet owner','Individual'), driver:{name:'Anil Reddy', phone:'99490 12873'},
    freight:52000, advance:46800, charges:[{head:'Tarpaulin', amount:600, mode:'with_balance'}],
    pod:{method:'driver', courier:'', awb:'', expected:'2026-11-12', receivedOn:'2026-11-10', lost:null, note:''},
    requests:[{id:'BR-1019', gross:5800, raisedOn:'2026-11-28', raisedBy:'mohit', status:'approved', decidedOn:'2026-11-29', payments:[]}],
    activity:[{t:'Balance request BR-1019 raised for ₹5,800', by:'Mohit Raj', at:'2026-11-28 12:00'},{t:'BR-1019 approved', by:'Super Admin', at:'2026-11-29 10:15'}]}),
  L({id:'LD-260360', lr:'LR-10571', shipper:'Harmilap Steel', from:'Ludhiana', to:'Mumbai', podAt:'2026-10-25', claimedBy:'mohit',
    carrier:carrier('Jai Mata Di Transport','Fleet owner','Individual'), driver:{name:'Baljit Singh', phone:'98155 70921'},
    freight:98000, advance:58800,
    pod:{method:'courier', courier:'Blue Dart', awb:'BD55018841', expected:'2026-11-05', receivedOn:'2026-11-04', lost:null, note:''},
    requests:[
      {id:'BR-1008', gross:20000, raisedOn:'2026-11-12', raisedBy:'mohit', status:'approved', decidedOn:'2026-11-13', payments:[{id:'p1', amount:19800, utr:'SBIN526111401234', mode:'RTGS', paidOn:'2026-11-14', advice:'SBI_advice_14Nov.pdf', by:'mohit', at:'2026-11-14 17:00'}]},
      {id:'BR-1027', gross:19200, raisedOn:'2026-12-01', raisedBy:'mohit', status:'approved', decidedOn:'2026-12-02', payments:[]}
    ],
    activity:[{t:'BR-1008 paid ₹19,800 by RTGS', by:'Mohit Raj', at:'2026-11-14 17:00'},{t:'BR-1027 approved', by:'Super Admin', at:'2026-12-02 09:00'}]}),
  L({id:'LD-260344', lr:'LR-10555', shipper:'Crescent Papers', from:'Kotputli', to:'Lucknow', podAt:'2026-10-18', claimedBy:'mohit',
    carrier:carrier('Royal Golden Roadways','Broker','Company'), driver:{name:'Harjinder Singh', phone:'98880 31002'},
    freight:36000, advance:32400,
    pod:{method:'driver', courier:'', awb:'', expected:'2026-10-30', receivedOn:'2026-10-29', lost:null, note:''},
    requests:[{id:'BR-0994', gross:3600, raisedOn:'2026-11-03', raisedBy:'mohit', status:'approved', decidedOn:'2026-11-04', payments:[{id:'p2', amount:3528, utr:'ICIC526110500871', mode:'NEFT', paidOn:'2026-11-05', advice:'ICICI_advice_5Nov.pdf', by:'mohit', at:'2026-11-05 15:20'}]}],
    activity:[{t:'BR-0994 paid ₹3,528 by NEFT', by:'Mohit Raj', at:'2026-11-05 15:20'}]}),
  L({id:'LD-260433', lr:'LR-10644', shipper:'Sundram Buildwell', from:'Baddi', to:'Delhi', podAt:'2026-11-14', claimedBy:'mohit',
    carrier:carrier('Shiv Shakti Logistics','Broker','Firm',{bank:null}), driver:{name:'Sanjay Kumar', phone:'98055 14390'},
    freight:19800, advance:17820,
    pod:{method:'driver', courier:'', awb:'', expected:'2026-11-22', receivedOn:'2026-11-21', lost:null, note:''},
    activity:[{t:'Original POD received on 21 Nov', by:'Mohit Raj', at:'2026-11-21 14:00'}]}),

  // Arun's loads
  L({id:'LD-260468', lr:'LR-10650', shipper:'Greenline Plastics', from:'Pune', to:'Nagpur', podAt:'2026-11-26', claimedBy:'arun',
    carrier:carrier('Vidarbha Movers','Fleet owner','Individual'), driver:{name:'Sunil Wankhede', phone:'98230 55190'},
    freight:31500, advance:28350,
    pod:{method:'courier', courier:'DTDC', awb:'D71230045', expected:'2026-12-08', receivedOn:'', lost:null, note:''},
    activity:[{t:'Claimed', by:'Arun Kumar', at:'2026-11-27 10:00'}]}),
  L({id:'LD-260455', lr:'LR-10661', shipper:'Meridian Foods', from:'Mundra', to:'Jodhpur', podAt:'2026-11-09', claimedBy:'arun',
    carrier:carrier('Marwar Road Carriers','Broker','Company'), driver:{name:'Bhanwar Lal', phone:'94141 27788'},
    freight:44500, advance:40050,
    pod:{method:'driver', courier:'', awb:'', expected:'2026-11-20', receivedOn:'2026-11-19', lost:null, note:''},
    requests:[{id:'BR-1033', gross:4450, raisedOn:'2026-12-05', raisedBy:'arun', status:'pending', payments:[]}],
    activity:[{t:'Balance request BR-1033 raised for ₹4,450', by:'Arun Kumar', at:'2026-12-05 16:00'}]})
];
