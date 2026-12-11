// Central brand + per-page <head> metadata (browser tab title, description,
// social previews). Note: every route under src/app is a 'use client' page,
// so only `metadata.root` is actually wired (layout.tsx's static export) —
// Next.js can't apply a different browser-tab title per route without a
// server-component page/layout for that segment. The other entries here
// are ready to use once/if a route gets its own server-rendered layout.
export const APP_CONTENT = {
  brand: {
    name: 'Loadsmart',
    productName: 'Super Admin',
  },
  metadata: {
    root: {
      title: 'Loadsmart Super Admin',
      description:
        'The Operations Console for Verifying Shippers, Managing Employees, and Tracking Referral Codes Across Loadsmart.',
    },
    auth: {
      title: 'Sign In · Loadsmart Super Admin',
      description:
        'Sign In to the Loadsmart Super Admin Console to Manage Verification, Employees, and Referral Codes.',
    },
    overview: {
      title: 'Analytics · Loadsmart Super Admin',
      description:
        'Customers, Users, and What Each Organisation is Billed on Loadsmart.',
    },
    verificationQueue: {
      title: 'Verification Queue · Loadsmart Super Admin',
      description:
        'Review and Decide on Pending Shipper Verification Applications, Oldest First.',
    },
    verificationQueueReview: {
      title: 'Review Application · Loadsmart Super Admin',
      description:
        'Judge Documents, Online and Physical KYC, and the Approval Decision for One Application.',
    },
    employees: {
      title: 'Employees · Loadsmart Super Admin',
      description:
        'Hire and Manage Desk, Field, and Sales Staff — Role Decides Access.',
    },
    employeesNew: {
      title: 'Add Team Member · Loadsmart Admin',
      description: 'Add a New Employee and Assign Their Role.',
    },
    employeesEdit: {
      title: 'Edit Employee · Loadsmart Super Admin',
      description: "Update an Employee's Details or Role.",
    },
    settings: {
      title: 'Settings · Loadsmart Super Admin',
      description:
        'Margin, Timers, Truck Types and Reason Codes for Loads Posted After a Save.',
    },
    referralCodes: {
      title: 'Referral Codes · Loadsmart Super Admin',
      description: 'Generate and Track Referral Codes Issued to Sales Staff.',
    },
    postAsShipper: {
      title: 'Post as Shipper · Loadsmart Super Admin',
      description: 'Post a Load on Behalf of a Shipper.',
    },
    loadConsole: {
      title: 'All Loads · Loadsmart Super Admin',
      description: 'Every Load on the Platform, from Posting to Payment.',
    },
  },
} as const;
