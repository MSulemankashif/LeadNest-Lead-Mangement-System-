const PageHeader = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between px-8 py-6 border-b border-line bg-white/60">
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {subtitle && <p className="text-stone text-sm mt-1">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export default PageHeader;
