from alembic import op

revision = "0003"
down_revision = "0002"


def upgrade():
    op.execute(
        "ALTER TABLE complaints ADD COLUMN location_id INTEGER NULL, ADD COLUMN equipment_identifier VARCHAR(100) NULL, ADD COLUMN deadline_at DATETIME NULL, ADD COLUMN original_deadline_at DATETIME NULL, ADD COLUMN sla_policy_id INTEGER NULL, ADD COLUMN sla_policy_version INTEGER NULL, ADD COLUMN escalation_level INTEGER NOT NULL DEFAULT 0"
    )
    op.execute(
        "ALTER TABLE attachments ADD COLUMN purpose VARCHAR(30) NOT NULL DEFAULT 'ORIGINAL_EVIDENCE'"
    )
    op.execute(
        "\nCREATE TABLE campus_location_qr_codes (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tlocation_id INTEGER NOT NULL, \n\ttoken_hash VARCHAR(64) NOT NULL, \n\tis_active BOOL NOT NULL, \n\tcreated_by INTEGER NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\trevoked_at DATETIME, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(location_id) REFERENCES campus_locations (id), \n\tUNIQUE (token_hash), \n\tFOREIGN KEY(created_by) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_campus_location_qr_codes_location_id ON campus_location_qr_codes (location_id)"
    )
    op.execute(
        "\nCREATE TABLE recurring_issue_groups (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tlocation_id INTEGER NOT NULL, \n\tcategory VARCHAR(80) NOT NULL, \n\tequipment_identifier VARCHAR(100) NOT NULL, \n\tincident_count INTEGER NOT NULL, \n\tanalysis_start DATETIME NOT NULL, \n\tanalysis_end DATETIME NOT NULL, \n\tfirst_detected_at DATETIME NOT NULL, \n\tlast_detected_at DATETIME NOT NULL, \n\tstatus VARCHAR(30) NOT NULL, \n\tPRIMARY KEY (id), \n\tUNIQUE (location_id, category, equipment_identifier), \n\tFOREIGN KEY(location_id) REFERENCES campus_locations (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_recurring_issue_groups_location_id ON recurring_issue_groups (location_id)"
    )
    op.execute(
        "\nCREATE TABLE sla_policies (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tdepartment_id INTEGER, \n\tpriority VARCHAR(20) NOT NULL, \n\tresolution_minutes INTEGER NOT NULL, \n\tescalation_interval_minutes INTEGER NOT NULL, \n\tpolicy_version INTEGER NOT NULL, \n\tis_active BOOL NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tupdated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tUNIQUE (department_id, priority, policy_version), \n\tFOREIGN KEY(department_id) REFERENCES departments (id)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE maintenance_recommendations (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\trecurring_issue_id INTEGER NOT NULL, \n\trecommendation TEXT NOT NULL, \n\trecommendation_source VARCHAR(30) NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\treviewed_by INTEGER, \n\treviewed_at DATETIME, \n\tstatus VARCHAR(30) NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(recurring_issue_id) REFERENCES recurring_issue_groups (id), \n\tFOREIGN KEY(reviewed_by) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_maintenance_recommendations_recurring_issue_id ON maintenance_recommendations (recurring_issue_id)"
    )
    op.execute(
        "\nCREATE TABLE complaint_deadline_history (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tcomplaint_id INTEGER NOT NULL, \n\tprevious_deadline DATETIME, \n\tnew_deadline DATETIME NOT NULL, \n\tchanged_by INTEGER NOT NULL, \n\treason VARCHAR(500) NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id), \n\tFOREIGN KEY(changed_by) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_complaint_deadline_history_complaint_id ON complaint_deadline_history (complaint_id)"
    )
    op.execute(
        "\nCREATE TABLE complaint_escalations (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tcomplaint_id INTEGER NOT NULL, \n\tescalation_level INTEGER NOT NULL, \n\tescalated_to INTEGER, \n\treason VARCHAR(500) NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tacknowledged_at DATETIME, \n\tPRIMARY KEY (id), \n\tUNIQUE (complaint_id, escalation_level), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id), \n\tFOREIGN KEY(escalated_to) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_complaint_escalations_complaint_id ON complaint_escalations (complaint_id)"
    )
    op.execute(
        "\nCREATE TABLE complaint_resolution_verifications (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tcomplaint_id INTEGER NOT NULL, \n\tverified_by INTEGER NOT NULL, \n\tverification_status VARCHAR(30) NOT NULL, \n\tverification_notes TEXT NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id), \n\tFOREIGN KEY(verified_by) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_complaint_resolution_verifications_complaint_id ON complaint_resolution_verifications (complaint_id)"
    )
    op.execute(
        "\nCREATE TABLE recurring_issue_members (\n\trecurring_issue_id INTEGER NOT NULL, \n\tcomplaint_id INTEGER NOT NULL, \n\tPRIMARY KEY (recurring_issue_id, complaint_id), \n\tFOREIGN KEY(recurring_issue_id) REFERENCES recurring_issue_groups (id), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id)\n)\n\n"
    )
    op.execute(
        "ALTER TABLE complaints ADD CONSTRAINT fk_complaints_location FOREIGN KEY (location_id) REFERENCES campus_locations(id)"
    )
    op.execute(
        "ALTER TABLE complaints ADD CONSTRAINT fk_complaints_sla FOREIGN KEY (sla_policy_id) REFERENCES sla_policies(id)"
    )
    op.execute(
        "CREATE INDEX ix_complaints_location_category ON complaints (location_id, created_at)"
    )
    op.execute(
        "INSERT INTO sla_policies (department_id,priority,resolution_minutes,escalation_interval_minutes,policy_version,is_active,created_at,updated_at) VALUES (NULL,'CRITICAL',120,60,1,1,UTC_TIMESTAMP(),UTC_TIMESTAMP())"
    )
    op.execute(
        "INSERT INTO sla_policies (department_id,priority,resolution_minutes,escalation_interval_minutes,policy_version,is_active,created_at,updated_at) VALUES (NULL,'HIGH',480,60,1,1,UTC_TIMESTAMP(),UTC_TIMESTAMP())"
    )
    op.execute(
        "INSERT INTO sla_policies (department_id,priority,resolution_minutes,escalation_interval_minutes,policy_version,is_active,created_at,updated_at) VALUES (NULL,'MEDIUM',1440,60,1,1,UTC_TIMESTAMP(),UTC_TIMESTAMP())"
    )
    op.execute(
        "INSERT INTO sla_policies (department_id,priority,resolution_minutes,escalation_interval_minutes,policy_version,is_active,created_at,updated_at) VALUES (NULL,'LOW',4320,60,1,1,UTC_TIMESTAMP(),UTC_TIMESTAMP())"
    )


def downgrade():
    raise RuntimeError("Restore a backup instead of destructive downgrade")
