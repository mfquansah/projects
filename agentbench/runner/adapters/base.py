from abc import ABC, abstractmethod

class AdapterUnavailable(Exception):
    """The real harness cannot run (missing CLI, flag or auth). Never substitute a model API call or a mock."""

class HarnessAdapter(ABC):
    harness: str
    @abstractmethod
    def preflight(self) -> dict: ...
    @abstractmethod
    def execute(self, config: dict, task: dict, run_dir): ...
    @abstractmethod
    def cancel(self) -> None: ...
    @abstractmethod
    def normalize(self, events: list) -> dict: ...
