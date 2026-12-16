from alembic import op

revision = "0002"
down_revision = "0001"


def upgrade():
    op.execute("ALTER TABLE users ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0")
    op.execute(
        "\nCREATE TABLE campus_locations (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tname VARCHAR(150) NOT NULL, \n\tkind VARCHAR(40) NOT NULL, \n\tbuilding VARCHAR(150) NOT NULL, \n\tdescription TEXT NOT NULL, \n\tverified BOOL NOT NULL, \n\tPRIMARY KEY (id), \n\tUNIQUE (name)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE emergency_contacts (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tname VARCHAR(100) NOT NULL, \n\tphone VARCHAR(30) NOT NULL, \n\tlocation VARCHAR(200) NOT NULL, \n\tverified BOOL NOT NULL, \n\tPRIMARY KEY (id)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE audit_logs (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tactor_id INTEGER NOT NULL, \n\taction VARCHAR(80) NOT NULL, \n\ttarget VARCHAR(100) NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(actor_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE chat_sessions (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tuser_id INTEGER NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute("CREATE INDEX ix_chat_sessions_user_id ON chat_sessions (user_id)")
    op.execute(
        "\nCREATE TABLE department_members (\n\tdepartment_id INTEGER NOT NULL, \n\tuser_id INTEGER NOT NULL, \n\tPRIMARY KEY (department_id, user_id), \n\tFOREIGN KEY(department_id) REFERENCES departments (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE lost_found_items (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tuser_id INTEGER NOT NULL, \n\tkind VARCHAR(10) NOT NULL, \n\tcategory VARCHAR(80) NOT NULL, \n\tdescription TEXT NOT NULL, \n\tcolor VARCHAR(80) NOT NULL, \n\tlocation VARCHAR(200) NOT NULL, \n\toccurred_at DATETIME NOT NULL, \n\tprivate_details TEXT NOT NULL, \n\tstatus VARCHAR(20) NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_lost_found_items_category ON lost_found_items (category)"
    )
    op.execute("CREATE INDEX ix_lost_found_items_kind ON lost_found_items (kind)")
    op.execute("CREATE INDEX ix_lost_found_items_user_id ON lost_found_items (user_id)")
    op.execute(
        "\nCREATE TABLE notifications (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tuser_id INTEGER NOT NULL, \n\tmessage VARCHAR(500) NOT NULL, \n\tkind VARCHAR(40) NOT NULL, \n\t`read` BOOL NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute("CREATE INDEX ix_notifications_user_id ON notifications (user_id)")
    op.execute(
        "\nCREATE TABLE resources (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tuser_id INTEGER NOT NULL, \n\ttitle VARCHAR(200) NOT NULL, \n\tdescription TEXT NOT NULL, \n\tsubject VARCHAR(150) NOT NULL, \n\tsemester INTEGER NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute("CREATE INDEX ix_resources_subject ON resources (subject)")
    op.execute("CREATE INDEX ix_resources_semester ON resources (semester)")
    op.execute(
        "\nCREATE TABLE timetable_entries (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tsubject VARCHAR(150) NOT NULL, \n\tsemester INTEGER NOT NULL, \n\tfaculty_id INTEGER NOT NULL, \n\tlocation_id INTEGER NOT NULL, \n\tday INTEGER NOT NULL, \n\tstart_time TIME NOT NULL, \n\tend_time TIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(faculty_id) REFERENCES users (id), \n\tFOREIGN KEY(location_id) REFERENCES campus_locations (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_timetable_cohort_day ON timetable_entries (semester, day)"
    )
    op.execute(
        "\nCREATE TABLE user_profiles (\n\tuser_id INTEGER NOT NULL, \n\tdisplay_name VARCHAR(100) NOT NULL, \n\tsemester INTEGER, \n\tPRIMARY KEY (user_id), \n\tFOREIGN KEY(user_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE attachments (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tuser_id INTEGER NOT NULL, \n\tcomplaint_id INTEGER, \n\titem_id INTEGER, \n\tresource_id INTEGER, \n\tfilename VARCHAR(100) NOT NULL, \n\tmime VARCHAR(80) NOT NULL, \n\tsize INTEGER NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id), \n\tFOREIGN KEY(item_id) REFERENCES lost_found_items (id), \n\tFOREIGN KEY(resource_id) REFERENCES resources (id), \n\tUNIQUE (filename)\n)\n\n"
    )
    op.execute("CREATE INDEX ix_attachments_resource_id ON attachments (resource_id)")
    op.execute("CREATE INDEX ix_attachments_complaint_id ON attachments (complaint_id)")
    op.execute("CREATE INDEX ix_attachments_item_id ON attachments (item_id)")
    op.execute(
        "\nCREATE TABLE chat_messages (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tsession_id INTEGER NOT NULL, \n\t`role` VARCHAR(20) NOT NULL, \n\ttext TEXT NOT NULL, \n\tsource VARCHAR(30) NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(session_id) REFERENCES chat_sessions (id)\n)\n\n"
    )
    op.execute("CREATE INDEX ix_chat_messages_session_id ON chat_messages (session_id)")
    op.execute(
        "\nCREATE TABLE complaint_assignments (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tcomplaint_id INTEGER NOT NULL, \n\tdepartment_id INTEGER NOT NULL, \n\tassigned_by INTEGER NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id), \n\tFOREIGN KEY(department_id) REFERENCES departments (id), \n\tFOREIGN KEY(assigned_by) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_complaint_assignments_complaint_id ON complaint_assignments (complaint_id)"
    )
    op.execute(
        "\nCREATE TABLE complaint_comments (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tcomplaint_id INTEGER NOT NULL, \n\tuser_id INTEGER NOT NULL, \n\ttext TEXT NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_complaint_comments_complaint_id ON complaint_comments (complaint_id)"
    )
    op.execute(
        "\nCREATE TABLE feedback (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tuser_id INTEGER NOT NULL, \n\tcomplaint_id INTEGER, \n\trating INTEGER NOT NULL, \n\ttext TEXT NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id), \n\tUNIQUE (complaint_id), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE lost_found_claims (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\titem_id INTEGER NOT NULL, \n\tuser_id INTEGER NOT NULL, \n\tevidence TEXT NOT NULL, \n\tstatus VARCHAR(20) NOT NULL, \n\tverified_by INTEGER, \n\tPRIMARY KEY (id), \n\tUNIQUE (item_id, user_id), \n\tFOREIGN KEY(item_id) REFERENCES lost_found_items (id), \n\tFOREIGN KEY(user_id) REFERENCES users (id), \n\tFOREIGN KEY(verified_by) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_lost_found_claims_item_id ON lost_found_claims (item_id)"
    )
    op.execute(
        "\nCREATE TABLE lost_found_matches (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\titem_id INTEGER NOT NULL, \n\tcandidate_id INTEGER NOT NULL, \n\tscore FLOAT NOT NULL, \n\texplanation TEXT NOT NULL, \n\tsource VARCHAR(30) NOT NULL, \n\tPRIMARY KEY (id), \n\tUNIQUE (item_id, candidate_id), \n\tFOREIGN KEY(item_id) REFERENCES lost_found_items (id), \n\tFOREIGN KEY(candidate_id) REFERENCES lost_found_items (id)\n)\n\n"
    )


def downgrade():
    raise RuntimeError("Restore a backup instead of destructive downgrade")
