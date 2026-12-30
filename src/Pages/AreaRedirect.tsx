import { Navigate, useLocation, useParams } from 'react-router';
import { segment, useApi } from '../api/pokeapi';
import type { LocationArea } from '../types/pokeapi';

/** An area is a part of its place, and is shown there. */
export default function AreaRedirect() {
  const { name = '' } = useParams();
  const { search } = useLocation();
  const area = useApi<LocationArea>(`location-area/${segment(name)}`);
  return (
    <Navigate
      to={`/location/${area.location.name}${search}#${area.name}`}
      replace
    />
  );
}
