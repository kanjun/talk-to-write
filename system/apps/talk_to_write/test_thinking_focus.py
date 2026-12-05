import json
import threading
from talk_to_write.claude_completion import ClaudeCompletion

from talk_to_write.essay_intentions import EssayIntentions
from talk_to_write.thinking_focus import recent_messages


def test_recent_context_keeps_passages_but_not_document_snapshots():
    messages: list[dict] = [{'id':str(i), 'role':'user', 'text':'A comment', 'context':{
        'body':'OLD WHOLE ESSAY', 'entry':{'body':'OLD WHOLE ESSAY'},
        'pointing':{'text':'Selected sentence', 'in_passage':'Its paragraph'}}} for i in range(20)]
    focused=recent_messages(messages)
    assert len(focused)==12
    assert focused[0]['id']=='8'
    assert 'OLD WHOLE ESSAY' not in json.dumps(focused)
    assert focused[-1]['context']['pointing']['text']=='Selected sentence'
    assert messages[0]['context']['body']=='OLD WHOLE ESSAY'


def test_large_old_draft_proposals_are_excluded():
    changes=[{'find':'old '*4000,'replace':'new '*4000}, {'find':'sentence','replace':'revision'}]
    result=recent_messages([{'id':'a','role':'assistant','text':'Here is my comment.','changes':changes}])[0]
    assert result['changes']==[changes[1]]
    assert result['text']=='Here is my comment.'
    assert result['omitted_large_proposals']


def test_memory_is_incremental_and_essay_scoped(tmp_path):
    class Completion(ClaudeCompletion):
        def __init__(self):
            self.cancelled=threading.Event()
            self.inputs=[]
        def _execute(self, prompt, **kwargs):
            data=json.loads(prompt);self.inputs.append(data)
            return json.dumps({'intentions':[{'text':'Give readers agency.','source_message_ids':['u']}]})
    root=tmp_path/'thinking'
    (root/'conversations').mkdir(parents=True)
    (root/'conversations'/'one.json').write_text(json.dumps({'messages':[
        {'id':'u','role':'user','text':'I want the essay to give readers agency.'},
        {'id':'a','role':'assistant','text':'My invented intention.'}]}))
    memory=EssayIntentions(root/'intentions');completion=Completion()
    memory._run('one',tmp_path,'model',completion)
    assert len(completion.inputs)==1
    assert [m['id'] for m in completion.inputs[0]['user_messages']]==['u']
    memory._run('one',tmp_path,'model',completion)
    assert len(completion.inputs)==1
    assert memory.read('one')['intentions'][0]['source_message_ids']==['u']
    assert memory.read('two')['intentions']==[]
