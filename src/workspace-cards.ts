import {
  button,
  defineCard,
  defineOpenMiniProgramAction,
  defineWorkspaceCardsController,
  region,
  text,
  viewDocument,
} from '@heybox/hb-sdk/card-controller';

const openNote = defineOpenMiniProgramAction();

function render(note: string) {
  const content = note || '还没有备忘，打开小程序写一条';
  return {
    cards: {
      'wukong-note': {
        documents: {
          '1x1': viewDocument([
            region('main', 'ready', [text(content), button('打开备忘', { action: openNote({}) })]),
          ]),
          '2x1': viewDocument([
            region('main', 'ready', [text(content), button('打开备忘', { action: openNote({}) })]),
          ]),
        },
      },
    },
  };
}

export default defineWorkspaceCardsController({
  cards: {
    'wukong-note': defineCard({ title: '悟空备忘', sizes: ['1x1', '2x1'], defaultSize: '1x1' }),
  },
  actions: { 'open-note': openNote },
  async refresh(ctx) {
    const saved = await ctx.storage?.getStorage({ key: 'example_wukong_workspace_note' });
    const note = typeof saved?.data === 'string' ? saved.data : '';
    return render(note);
  },
});
