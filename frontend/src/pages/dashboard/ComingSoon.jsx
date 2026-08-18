import PageHeader from "../../components/PageHeader";

const ComingSoon = ({ title, phase, description }) => (
  <div>
    <PageHeader title={title} subtitle={description} />
    <div className="p-8">
      <div className="card p-12 text-center">
        <span className="text-xs uppercase tracking-wide bg-clay/10 text-clay px-2 py-1 rounded-full">
          {phase}
        </span>
        <h2 className="text-xl font-semibold mt-4">Coming in the next build</h2>
        <p className="text-stone text-sm mt-2 max-w-md mx-auto">
          {title} is scheduled for {phase}. Tell Claude "next step" to continue building it.
        </p>
      </div>
    </div>
  </div>
);

export default ComingSoon;
