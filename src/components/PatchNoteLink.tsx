import { Typography } from "antd";

// Underlined so links stand out from the help text around them by more than
// colour alone (WCAG 1.4.1).
const Link = ({ href, label }: PatchNoteEntry) => (
  <Typography.Link
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    underline
  >
    {label}
  </Typography.Link>
);

export interface PatchNoteEntry {
  href: string;
  label: string;
}

interface PatchNoteLinkProps extends PatchNoteEntry {
  heading?: string;
}

export const PatchNoteLink: React.FC<PatchNoteLinkProps> = ({
  href,
  label,
  heading = "Patch Note related",
}) => (
  <p>
    {heading} <Link href={href} label={label} />
  </p>
);

interface PatchNoteSectionProps {
  entries: PatchNoteEntry[];
  heading?: string;
}

export const PatchNoteSection: React.FC<PatchNoteSectionProps> = ({
  entries,
  heading = "Patch Note related :",
}) => (
  <>
    <p>{heading}</p>
    {entries.map((entry) => (
      <p key={entry.href}>
        <Link href={entry.href} label={entry.label} />
      </p>
    ))}
  </>
);
