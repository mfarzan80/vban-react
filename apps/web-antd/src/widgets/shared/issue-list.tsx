import type { DocumentIssue } from '@vben/data-grid';

import { Alert } from 'antd';

function IssueList({ issues }: { issues: DocumentIssue[] }) {
  return (
    <ul className="m-0 ps-5">
      {issues.map((issue, index) => (
        <li key={index}>
          <code dir="ltr">{issue.file}</code> → <code dir="ltr">{issue.path}</code> · {issue.message}
        </li>
      ))}
    </ul>
  );
}

/** Error card shown in place of a widget whose JSON is invalid. */
function WidgetIssues({ issues, title }: { issues: DocumentIssue[]; title: string }) {
  return <Alert description={<IssueList issues={issues} />} showIcon title={title} type="error" />;
}

export { IssueList, WidgetIssues };
