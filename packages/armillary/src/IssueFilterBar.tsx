import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { useMediaQuery } from "@astryxdesign/core/hooks";
import { Icon } from "@astryxdesign/core/Icon";
import { PowerSearch, type PowerSearchFilter } from "@astryxdesign/core/PowerSearch";
import { Section } from "@astryxdesign/core/Section";
import { Selector } from "@astryxdesign/core/Selector";
import { Stack } from "@astryxdesign/core/Stack";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { RotateCcw, Search } from "lucide-react";
import { useMemo } from "react";
import {
  buildIssueFilterConfig,
  type FilterableIssue,
  ISSUE_SORT_OPTIONS,
  type IssueScopeCounts,
  type IssueSortKey,
  type IssueStatusScope,
} from "./issue-filter.ts";
import { isIssueStatus, ISSUE_STATUS_VALUES, issueStatusLabels } from "./issue-status.ts";
import type { LabelItem } from "./LabelPill.tsx";

const SCOPE_OPTIONS: readonly { readonly id: IssueStatusScope; readonly label: string }[] = [
  { id: "all", label: "All" },
  ...ISSUE_STATUS_VALUES.map((status) => ({ id: status, label: issueStatusLabels[status] })),
];

export interface IssueFilterBarProps {
  issues: readonly FilterableIssue[];
  labels: readonly LabelItem[];
  scope: IssueStatusScope;
  onScopeChange: (scope: IssueStatusScope) => void;
  filters: readonly PowerSearchFilter[];
  onFiltersChange: (filters: PowerSearchFilter[]) => void;
  sort: IssueSortKey;
  onSortChange: (sort: IssueSortKey) => void;
  counts: IssueScopeCounts;
  filteredCount: number;
  onReset: () => void;
  idPrefix?: string;
}

export function IssueFilterBar({
  issues,
  labels,
  scope,
  onScopeChange,
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  counts,
  filteredCount,
  onReset,
  idPrefix = "issue-filter",
}: IssueFilterBarProps) {
  const isCompact = useMediaQuery("(max-width: 48rem)");
  const config = useMemo(() => buildIssueFilterConfig(issues, labels), [issues, labels]);
  const isFiltered = scope !== "all" || filters.length > 0;
  const hasNonDefaultState = isFiltered || sort !== "priority";

  return (
    <Section variant="transparent" dividers={["bottom"]} padding={0} paddingBlockEnd={3}>
      <Stack gap={2} data-issue-filter-bar="">
        <PowerSearch
          config={config}
          filters={filters}
          onChange={(next) => onFiltersChange([...next])}
          label="Filter project issues"
          placeholder={
            isCompact
              ? "Search or filter issues…"
              : "Search issues or filter by status, label, assignee, priority, agent session…"
          }
          size="sm"
          startIcon={<Icon icon={Search} size="sm" />}
          {...(isFiltered ? { resultCount: `${filteredCount} of ${issues.length}` } : {})}
          data-issue-power-search=""
        />
        <Stack direction="horizontal" gap={2} vAlign="center" justify="between" wrap="wrap">
          {isCompact ? (
            <Selector
              label="Filter issues by status"
              isLabelHidden
              id={`${idPrefix}-status`}
              variant="secondary"
              size="sm"
              value={scope}
              onChange={(value) => {
                if (value === "all" || isIssueStatus(value)) {
                  onScopeChange(value);
                }
              }}
              options={SCOPE_OPTIONS.map(({ id, label }) => ({
                value: id,
                label: id === "all" ? `Status: All (${counts.all})` : `${label} (${counts[id]})`,
              }))}
            />
          ) : (
            <Stack
              direction="horizontal"
              gap={1}
              vAlign="center"
              wrap="wrap"
              role="group"
              aria-label="Filter issues by status"
            >
              {SCOPE_OPTIONS.map(({ id, label }) => {
                const count = counts[id];
                return (
                  <ToggleButton
                    key={id}
                    label={`${label} (${count})`}
                    isPressed={scope === id}
                    size="sm"
                    data-issue-scope={id}
                    onPressedChange={(pressed) => onScopeChange(pressed ? id : "all")}
                  >
                    {label}
                    {(id === "all" || count > 0) && (
                      <>
                        {" "}
                        <Badge label={count} />
                      </>
                    )}
                  </ToggleButton>
                );
              })}
            </Stack>
          )}
          <Stack direction="horizontal" gap={1.5} vAlign="center" wrap="wrap">
            <Selector
              label="Sort issues"
              isLabelHidden
              id={`${idPrefix}-sort`}
              variant="secondary"
              size="sm"
              value={sort}
              onChange={(value) => {
                if (
                  value === "priority" ||
                  value === "newest" ||
                  value === "oldest" ||
                  value === "updated" ||
                  value === "number_desc"
                ) {
                  onSortChange(value);
                }
              }}
              options={[...ISSUE_SORT_OPTIONS]}
            />
            {hasNonDefaultState && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                label="Reset"
                icon={<Icon icon={RotateCcw} />}
                onClick={onReset}
              />
            )}
          </Stack>
        </Stack>
      </Stack>
    </Section>
  );
}
