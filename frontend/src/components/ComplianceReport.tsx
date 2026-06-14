import React from 'react';
import { AlertTriangle, CheckCircle2, ClipboardCheck, XCircle } from 'lucide-react';
import type { ComplianceReport as ComplianceReportType } from '../types';

interface ComplianceReportProps {
  report: ComplianceReportType;
}

export const ComplianceReport: React.FC<ComplianceReportProps> = ({ report }) => {
  return (
    <section className="bg-white rounded-lg shadow-md border border-gray-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-indigo-600" />
          <h3 className="text-lg font-black text-gray-800 uppercase tracking-tight">Compliance Report</h3>
        </div>
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-black uppercase ${report.is_compliant ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
          {report.is_compliant ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
          {report.status}
        </span>
      </div>

      {report.violations.length > 0 ? (
        <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3">
          <div className="flex items-center gap-2 text-sm font-bold text-red-800">
            <AlertTriangle className="w-4 h-4" />
            Violations
          </div>
          <ul className="mt-2 space-y-1 text-sm text-red-700">
            {report.violations.map((violation) => (
              <li key={violation}>{violation}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
          No HOS violations detected for the generated schedule.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {report.rules_applied.map((rule) => (
          <div key={rule.label} className="rounded-md border border-gray-200 p-3">
            <div className="flex items-start gap-2">
              {rule.passed ? (
                <CheckCircle2 className="mt-0.5 w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <XCircle className="mt-0.5 w-4 h-4 text-red-600 flex-shrink-0" />
              )}
              <div>
                <p className="text-sm font-black text-gray-900">{rule.label}</p>
                <p className="text-xs text-gray-500">{rule.detail}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
