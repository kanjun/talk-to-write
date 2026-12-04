import pytest

from talk_to_write.render import render


@pytest.mark.parametrize("marker", ["-", "*", "+"])
def test_bullets_follow_prose_without_blank_line(marker):
    result = render(f'Introductory sentence:\n{marker} **practice** = repetition\n{marker} play = curiosity')
    assert result == '<p>Introductory sentence:</p>\n<ul>\n<li><strong>practice</strong> = repetition</li>\n<li>play = curiosity</li>\n</ul>'


def test_ordered_list_and_nested_bullets():
    result = render('Intro:\n1. First\n    - Child\n2. Second')
    assert '<ol>' in result and '<ul>' in result
    assert '<li>Child</li>' in result and '<li>Second</li>' in result


def test_list_in_footnote():
    result = render('Words[^note]\n\n[^note]: Intro:\n    - First\n    - Second')
    assert '<ul>\n<li>First</li>\n<li>Second</li>\n</ul>' in result


@pytest.mark.parametrize("text", [
    '```\nIntro\n- literal\n```',
    '    Intro\n    - literal',
    'Intro `code\n- literal` ends here',
    'Intro\n2. Not a new list',
])
def test_code_and_noninitial_numbers_do_not_become_lists(text):
    result = render(text)
    assert '<ul>' not in result and '<ol>' not in result
