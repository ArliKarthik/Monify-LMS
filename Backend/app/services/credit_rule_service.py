from app.enums.loan import SystemDecision
from app.repositories.rule_configuration_repository import RuleConfigurationRepository

class CreditRuleService:
    def __init__(self):
        self.repo = RuleConfigurationRepository()

    async def evaluate_cibil(self, score: int) -> SystemDecision:
        # 🔒 Safety check
        if score < 300 or score > 900:
            raise ValueError("Invalid CIBIL score")

        rules = await self.repo.get_active_cibil_rules()

        for rule in rules:
            if rule["min_score"] <= score <= rule["max_score"]:
                return SystemDecision(rule["decision"])

        # 🔥 This should NEVER happen if rules are correct
        raise ValueError("No matching CIBIL rule found")
