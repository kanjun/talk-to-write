import pytest

from talk_to_write.paragraph_edits import paragraph_changes, sentence_changes, split_suggestions


@pytest.mark.parametrize('before,after', [
    ('Keep this. Delete this.\n\nOld second paragraph.\n\nLast.', 'Keep this.\n\nNew second paragraph.\n\nLast.'),
    ('First.\n\nSecond.\n\nThird.', 'New first.\n\nSecond and third.'),
    ('First.\n\nSecond.', 'First.\n\nInserted.\n\nSecond revised.'),
    ('First.\n\nSecond.', ''),
    ('First.\n\nSecond.', 'First. Second.'),
    ('Same.\n\nSame.', 'Different.\n\nSame.'),
])
def test_independent_parts_reconstruct_the_exact_proposal(before, after):
    result = before
    for old, new in reversed(paragraph_changes(before, after)):
        result = result.replace(old, new, 1)
    assert result == after


def test_first_paragraph_deletion_can_be_accepted_without_other_revisions():
    before = 'Keep this. Delete this.\n\nOld second paragraph.\n\nLast.'
    after = 'Keep this.\n\nNew second paragraph.\n\nLast.'
    original = {'id': 'proposal', 'status': 'pending', 'source': 'chat', 'find': before,
                'replace': after, 'options': [after], 'why': 'Tighter prose.'}
    items = split_suggestions([original], before)
    assert len(items) == 3
    assert items[0]['status'] == 'split'
    first, second = items[1:]
    assert first['find'] == ' Delete this.'
    assert first['replace'] == ''
    partial = before.replace(first['find'], first['replace'], 1)
    assert partial == 'Keep this.\n\nOld second paragraph.\n\nLast.'
    first['status'] = 'accepted'
    assert split_suggestions(items, partial) == items
    assert second['status'] == 'pending'
    assert original['status'] == 'pending'


def test_ambiguous_paragraphs_and_stale_proposals_are_not_reanchored():
    before = 'Same.\n\nOther.'
    item = {'id': 'proposal', 'status': 'pending', 'source': 'chat', 'find': before,
            'replace': 'Changed.\n\nDifferent.'}
    assert split_suggestions([item], 'Same.\n\n' + before) == [item]
    assert split_suggestions([item], 'New essay.') == [item]


@pytest.mark.parametrize('before,after', [
    ('Keep this. Delete this. Last is dull.', 'Keep this. Last is vivid.'),
    ('Dr. Smith agrees. We disagree. End.', 'Dr. Smith agrees. We object. End.'),
    ('First sentence. Second sentence.', 'First combined sentence.'),
    ('First sentence. Second sentence.', 'New beginning. First sentence. New middle. Second sentence.'),
    ('First sentence. Second sentence.', ''),
])
def test_sentence_parts_preserve_exact_combined_text(before, after):
    result = before
    for old, new in reversed(sentence_changes(before, after)):
        result = result.replace(old, new, 1)
    assert result == after


def test_existing_paragraph_children_get_sentence_controls_once():
    before = 'Keep this. Remove this. Make this stronger.'
    after = 'Keep this. Make this clearer.'
    item = dict(id='old-p0', parent_suggestion='old', status='pending', source='chat',
                find=before, replace=after)
    items = split_suggestions([item], before)
    children = items[1:]
    assert len(children) == 2
    assert children[0]['find'] == ' Remove this.'
    partial = before.replace(children[0]['find'], children[0]['replace'], 1)
    children[0]['status'] = 'accepted'
    assert partial == 'Keep this. Make this stronger.'
    assert split_suggestions(items, partial) == items
