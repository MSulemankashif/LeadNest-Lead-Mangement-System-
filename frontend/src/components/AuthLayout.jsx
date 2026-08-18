const stages = ["New", "Contacted", "Touring", "Offer", "Closed"];

const BrandPanel = () => (
  <div className="hidden lg:flex flex-col justify-between w-[42%] bg-ink text-sand px-12 py-12 relative overflow-hidden">
    {/* Skyline silhouette, faint, along the bottom */}
    <svg
      className="absolute bottom-0 left-0 w-full opacity-[0.08]"
      viewBox="0 0 400 120"
      preserveAspectRatio="none"
      fill="#EFE2C0"
    >
      <rect x="10" y="40" width="28" height="80" />
      <rect x="46" y="60" width="20" height="60" />
      <rect x="74" y="20" width="34" height="100" />
      <rect x="116" y="70" width="24" height="50" />
      <rect x="148" y="45" width="18" height="75" />
      <rect x="174" y="55" width="30" height="65" />
      <rect x="212" y="15" width="26" height="105" />
      <rect x="246" y="65" width="20" height="55" />
      <rect x="274" y="35" width="32" height="85" />
      <rect x="314" y="58" width="22" height="62" />
      <rect x="344" y="25" width="30" height="95" />
    </svg>

    <div className="relative">
      <span className="font-display text-2xl font-semibold tracking-tight">LeadNest</span>
      <p className="mt-1 text-sand/60 text-sm">Lead management for real estate teams</p>
    </div>

    <div className="relative">
      <h2 className="font-display text-3xl leading-tight mb-8 max-w-sm">
        Every inquiry, tracked from first click to closed deal.
      </h2>

      {/* Signature: the lead pipeline, rendered as a vertical funnel */}
      <div className="space-y-3">
        {stages.map((stage, i) => {
          const width = 100 - i * 14;
          return (
            <div key={stage} className="flex items-center gap-4">
              <span className="text-xs text-sand/50 w-16 shrink-0">{stage}</span>
              <div className="h-2 rounded-full bg-gold/90" style={{ width: `${width}%`, opacity: 1 - i * 0.12 }} />
            </div>
          );
        })}
      </div>
      <p className="mt-8 text-sm text-sand/50 max-w-xs">
        Agents in Karachi, Lahore and Islamabad use LeadNest to keep every buyer inquiry moving.
      </p>
    </div>
  </div>
);

const AuthLayout = ({ children }) => (
  <div className="min-h-screen flex bg-sand">
    <BrandPanel />
    <div className="flex-1 flex items-center justify-center px-6 py-12">
      <div className="w-full max-w-md">{children}</div>
    </div>
  </div>
);

export default AuthLayout;
