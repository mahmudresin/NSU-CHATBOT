"""Language detection tests."""
import pytest
from app.services.language_service import detect_language


def test_detect_english():
    assert detect_language("What is the NSU academic policy?") == "en"


def test_detect_bangla():
    assert detect_language("এনএসইউ-এর একাডেমিক পলিসি কী?") == "bn"


def test_detect_banglish():
    result = detect_language("TCP ar UDP er moddhe ki difference ache ami bujhte chai")
    assert result == "banglish"


def test_detect_mixed():
    result = detect_language("CGPA improve করতে কি strategy follow করব?")
    assert result == "mixed"
