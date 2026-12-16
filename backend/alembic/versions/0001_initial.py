from alembic import op

revision = "0001"
down_revision = None


def upgrade():
    op.execute(
        "\nCREATE TABLE departments (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tname VARCHAR(100) NOT NULL, \n\tPRIMARY KEY (id), \n\tUNIQUE (name)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE users (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tusername VARCHAR(60) NOT NULL, \n\temail VARCHAR(254) NOT NULL, \n\tpassword_hash VARCHAR(255) NOT NULL, \n\t`role` VARCHAR(30) NOT NULL, \n\tactive BOOL NOT NULL, \n\tlanguage VARCHAR(2) NOT NULL, \n\tPRIMARY KEY (id), \n\tUNIQUE (username), \n\tUNIQUE (email)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE complaints (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tuser_id INTEGER NOT NULL, \n\ttitle VARCHAR(200) NOT NULL, \n\tdescription TEXT NOT NULL, \n\tlocation VARCHAR(200) NOT NULL, \n\tstatus VARCHAR(30) NOT NULL, \n\tdepartment_id INTEGER, \n\tidempotency_key VARCHAR(80) NOT NULL, \n\tanalysis JSON NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tUNIQUE (user_id, idempotency_key), \n\tFOREIGN KEY(user_id) REFERENCES users (id), \n\tFOREIGN KEY(department_id) REFERENCES departments (id)\n)\n\n"
    )
    op.execute("CREATE INDEX ix_complaints_user_id ON complaints (user_id)")
    op.execute("CREATE INDEX ix_complaints_status ON complaints (status)")
    op.execute(
        "\nCREATE TABLE refresh_tokens (\n\tdigest VARCHAR(64) NOT NULL, \n\tuser_id INTEGER NOT NULL, \n\texpires DATETIME NOT NULL, \n\trevoked BOOL NOT NULL, \n\tPRIMARY KEY (digest), \n\tFOREIGN KEY(user_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "\nCREATE TABLE complaint_status_history (\n\tid INTEGER NOT NULL AUTO_INCREMENT, \n\tcomplaint_id INTEGER NOT NULL, \n\tactor_id INTEGER NOT NULL, \n\tstatus VARCHAR(30) NOT NULL, \n\tcreated_at DATETIME NOT NULL, \n\tPRIMARY KEY (id), \n\tFOREIGN KEY(complaint_id) REFERENCES complaints (id), \n\tFOREIGN KEY(actor_id) REFERENCES users (id)\n)\n\n"
    )
    op.execute(
        "CREATE INDEX ix_complaint_status_history_complaint_id ON complaint_status_history (complaint_id)"
    )


def downgrade():
    raise RuntimeError("Restore a backup instead of destructive downgrade")
