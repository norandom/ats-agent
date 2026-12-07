# Implementation Plan

- [x] 1. Confirm the design's preconditions still hold before editing steering
  - Confirm the execution-mode rule, the technology steering and the agent index have no uncommitted changes, so later diffs measure only this spec's edits
  - Confirm the technology steering live-authoring section still has the live flow, the CLI note and the Headless demo heading in the order the design assumes, plus an Updated date line; confirm the agent index still has its steering defaults line
  - Confirm the retained live driver, the document-session skill-flow reference, the privacy check and its private facts input exist at the expected paths, and that the driver still accepts only fictional fixtures
  - Done when every precondition is confirmed, or a revalidation trigger is reported to the user and implementation stops
  - _Requirements: 2.1, 4.2, 4.3_

- [x] 2. Core steering rules
- [x] 2.1 (P) Write the implementation-first steering rule
  - Create the new rule file with the Rule, Test assets, Why and Scope sections from the design content outline
  - State the single explicit-request exception and include no list of waiving purposes
  - Name the sanctioned scripts (amended 2026-12-07: the live driver plus the composer and the live plan player), label the fantasy dataset as demo content, keep the headless demo a regression asset, and exempt the mandatory privacy check and implementation-phase tests
  - Reference routing/verification and execution mode by file name without restating them; no em dashes, no candidate data
  - Done when the new rule file exists and satisfies every required statement and invariant in the design's IF outline
  - _Boundary: IF_
  - _Requirements: 1.1, 1.2, 1.3, 4.1, 4.2, 4.3_
- [x] 2.2 (P) Add live routing and verification rules to the technology steering
  - Insert the Routing and verification subsection between the CLI note and the Headless demo heading, positioned by heading rather than line number
  - Cover the two live routes, the no-headless-substitute rule with a cross-reference, the composed plan route for candidate documents (amended 2026-12-07), mandatory live read-back with receipts as supporting evidence only, saved-file confirmation, no response-count success, and the contradiction rule with no numeric threshold
  - No em dashes, no candidate data
  - Done when the subsection exists with all seven required statements and the file's diff touches nothing else except the Updated date line
  - _Boundary: TECH-RV_
  - _Requirements: 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4_

- [x] 3. Register the governing steering files in the agent index
  - Change the steering defaults line to list the core files plus the implementation-first rule and the execution-mode rule, with no rule text
  - Done when the defaults line matches the design's exact target line and the index diff is a single line
  - _Requirements: 5.1, 5.2_

- [x] 4. Validate the corrective steering and privacy before commit
  - Confirm the execution-mode rule file is unchanged
  - Run the design's content checks (T2 to T4) for the new rule, the technology subsection and the index line using existing search and diff tools only
  - Confirm the new rule and the technology subsection name the same live driver path; if the new rule names a skill-flow path, confirm it matches the technology subsection
  - Confirm no em dashes appear in added lines only: the new rule file and the diff additions to the technology steering and the agent index
  - Stage the new rule file, the technology steering, the agent index and this spec's documents, then run the repository privacy check, which covers both the working tree and the staged content
  - Done when checks T1 to T5 and the consistency and em-dash checks all pass, with results recorded in the completion report
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 5.1, 5.2_
