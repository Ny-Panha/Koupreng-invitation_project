import runpy
import unittest
from pathlib import Path

check_plan = runpy.run_path(str(Path(__file__).with_name("check-staging-plan.py")))["check_plan"]


class StagingPlanTests(unittest.TestCase):
    def setUp(self):
        def identities(prefix):
            return {
                "user_origin": f"https://{prefix}.example.test",
                "admin_origin": f"https://admin.{prefix}.example.test",
                **{field: f"{prefix}/{field}" for field in ("mysql", "redis", "media", "backups", "secrets_scope")},
            }

        self.plan = {
            "commit": "a" * 40,
            "staging": identities("stage"),
            "production": identities("prod"),
            "mysql_version": "8.4.9",
            "payment_mode": "fixture-only",
            "telegram_mode": "disabled",
        }

    def test_distinct_fixture_only_plan_passes(self):
        self.assertEqual([], check_plan(self.plan))

    def test_checks_both_production_origins(self):
        self.plan["staging"]["user_origin"] = "https://ADMIN.PROD.example.test:443/"
        self.plan["staging"]["admin_origin"] = "https://PROD.example.test/"
        self.assertEqual(2, len(check_plan(self.plan)))

    def test_duplicate_staging_origins_are_rejected(self):
        self.plan["staging"]["admin_origin"] = self.plan["staging"]["user_origin"]
        self.assertIn("distinct User and Admin", check_plan(self.plan)[0])

    def test_rejects_non_origin_input_without_echoing_it(self):
        for value in ("http://stage.example.test", "https://private@stage.example.test", "https://stage.example.test/a", "https://stage.example.test:"):
            with self.subTest(value=value):
                self.plan["staging"]["user_origin"] = value
                problems = check_plan(self.plan)
                self.assertEqual(1, len(problems))
                self.assertNotIn(value, problems[0])

    def test_shared_resources_are_rejected(self):
        for field in ("mysql", "redis", "media", "backups", "secrets_scope"):
            self.plan["staging"][field] = self.plan["production"][field]
        self.assertEqual(5, len(check_plan(self.plan)))

    def test_live_integrations_and_old_database_are_rejected(self):
        self.plan.update(payment_mode="live", telegram_mode="live", mysql_version="8.0.39")
        self.assertEqual(3, len(check_plan(self.plan)))

    def test_incomplete_plan_is_rejected(self):
        del self.plan["staging"]["redis"]
        self.assertEqual(1, len(check_plan(self.plan)))
        self.assertEqual(1, len(check_plan(None)))


if __name__ == "__main__":
    unittest.main()
