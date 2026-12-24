import heroArt from '../assets/images/anime_hub_hero_1798075809293.jpg';
import sudokuCover from '../assets/images/cover_sudoku_manga_1798075813631.jpg';
import cover2048 from '../assets/images/cover_2048_manga_1798075813548.jpg';
import caroCover from '../assets/images/cover_caro_manga_1798075813683.jpg';
import minesCover from '../assets/images/cover_mines_manga_1798075815196.jpg';

export interface HubGameItem {
  id: string;
  issueLabel: string;
  title: string;
  genre: string;
  description: string;
  coverImage: string;
  playable: boolean;
  statusText: string;
  accent: string;
}

export const HERO_ARTWORK = heroArt;

export const GAMES_CATALOG: HubGameItem[] = [
  {
    id: 'sudoku',
    issueLabel: 'Tập 01',
    title: 'Sudoku Manga',
    genre: 'Giải đố logic',
    description: '5 độ khó, thử thách hằng ngày, ghi chú thông minh, hoàn tác, gợi ý phân tích và bảng thành tích.',
    coverImage: sudokuCover,
    playable: true,
    statusText: 'Chơi ngay',
    accent: '#E63946',
  },
  {
    id: '2048',
    issueLabel: 'Tập 02',
    title: '2048 Mực Đỏ',
    genre: 'Ghép số tốc độ',
    description: 'Trượt và hợp nhất các ô số phong cách comic bùng nổ, chế độ sinh tồn và bảng kỷ lục.',
    coverImage: cover2048,
    playable: false,
    statusText: 'Sắp ra mắt',
    accent: '#F4B400',
  },
  {
    id: 'caro',
    issueLabel: 'Tập 03',
    title: 'Caro Chiến Thuật',
    genre: 'Đối kháng cờ bàn',
    description: 'Đấu trí 5 quân liên tiếp với AI nhiều cấp độ hoặc chơi 2 người ngay trên cùng thiết bị.',
    coverImage: caroCover,
    playable: false,
    statusText: 'Sắp ra mắt',
    accent: '#2B3A67',
  },
  {
    id: 'minesweeper',
    issueLabel: 'Tập 04',
    title: 'Dò Mìn Samurai',
    genre: 'Suy luận nhanh',
    description: 'Bản đồ lưới mực cổ điển với thao tác cắm cờ mượt mà, mở nhanh và chế độ không đoán mò.',
    coverImage: minesCover,
    playable: false,
    statusText: 'Sắp ra mắt',
    accent: '#1F9D6E',
  },
];
