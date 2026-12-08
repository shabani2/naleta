import type { ReactNode } from "react";

import styles from "./operations.module.css";

export function OperationsFrame({ children }: { children: ReactNode }) {
  return <div className={styles.frame}>{children}</div>;
}

export function OperationsHeading({ section, title, description, children, actions }: {
  section: string;
  title: string;
  description?: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className={styles.heading}>
      <div className="min-w-0">
        <p className={styles.kicker}>{section}</p>
        <h1>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
