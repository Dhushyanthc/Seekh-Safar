import type { ComponentType } from 'react';
import PieceBig from './PieceBig';
import PieceBill from './PieceBill';
import PieceBin from './PieceBin';
import PieceBoxes from './PieceBoxes';
import PieceCal from './PieceCal';
import PieceCash from './PieceCash';
import PieceChat from './PieceChat';
import PieceDown from './PieceDown';
import PieceMachine from './PieceMachine';
import PiecePeople from './PiecePeople';
import PiecePhone from './PiecePhone';
import PiecePile from './PiecePile';
import PiecePot from './PiecePot';
import PieceThink from './PieceThink';
import PieceTiffin from './PieceTiffin';
import PieceTired from './PieceTired';
import PieceUp from './PieceUp';
import type { PieceProps } from './types';

export const PIECES: Record<string, ComponentType<PieceProps>> = {
  big: PieceBig,
  bill: PieceBill,
  bin: PieceBin,
  boxes: PieceBoxes,
  cal: PieceCal,
  cash: PieceCash,
  chat: PieceChat,
  down: PieceDown,
  machine: PieceMachine,
  people: PiecePeople,
  phone: PiecePhone,
  pile: PiecePile,
  pot: PiecePot,
  think: PieceThink,
  tiffin: PieceTiffin,
  tired: PieceTired,
  up: PieceUp,
};
