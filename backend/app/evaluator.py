from contracts.schemas import Evaluation, StepSecret


def evaluate(secret: StepSecret, option: str | None, hint_used: bool) -> Evaluation:
    if option is None:
        return Evaluation(correct=False, dont_know=True, score_delta=-10, xp=0)
    if not isinstance(option, str) or option not in secret.option_tags:
        raise ValueError("Geçersiz şık.")
    if option == secret.correct_option:
        return Evaluation(correct=True, score_delta=10 if hint_used else 20,
                          xp=5 if hint_used else 10)
    return Evaluation(correct=False, misconception_tag=secret.option_tags[option],
                      score_delta=-15, xp=0)
