export type RoomKind =
  | 'stair'
  | 'car'
  | 'wet'
  | 'circ'
  | 'pooja'
  | 'living'
  | 'bed'
  | 'vent'
  | 'residual'
  | 'bal'
  | 'util'
  | 'store'
  | 'open';

export interface RoomSpec {
  id: string;
  name: string;
  x_ft: number;
  y_ft: number;
  w_ft: number;
  h_ft: number;
  gross_box_sqft?: number;
  net_clear_sqft?: number;
  kind: RoomKind;
  source: string;
  wall_height_ft: number;
}

export interface WallRectSpec {
  id: string;
  kind: 'external' | 'internal' | 'guest_tenant_solid' | 'parapet';
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  note?: string;
}

export interface FloorSpec {
  key: 'gf' | 'ff' | 'tf';
  label: string;
  level: string;
  gross_room_boxes_sqft: number;
  net_clear_labelled_sqft: number;
  wall_area_sqft: number;
  net_residual_sqft: number;
  computed_exact_sum_sqft: number;
  computed_rounded_sum_sqft: number;
  walls: WallRectSpec[];
  rooms: RoomSpec[];
}

export interface GateSpec {
  name: string;
  edge: 'north' | 'west';
  x_from?: number;
  x_to?: number;
  y_from?: number;
  y_to?: number;
  note: string;
}

export interface OhtTankSpec {
  id: string;
  cx_ft: number;
  cy_ft: number;
  diameter_ft: number;
  height_ft: number;
  assumed: boolean;
}

export interface VehicleFootprintSpec {
  id: 'brezza' | 'thar' | 'swift';
  label: string;
  width_ft: number;
  length_ft: number;
  x_min: number;
  x_max: number;
  y_min: number;
  y_max: number;
  cx_ft: number;
  cy_ft: number;
  rear_to_car_bay_line_ft: number;
  rear_to_entry_wall_face_ft: number;
  rear_to_entry_wall_ft: number;
  west_walkway_ft: number;
  east_passenger_clearance_ft: number;
}

export interface GeometryRevG {
  project: string;
  units: string;
  plot: {
    width_ft: number;
    depth_ft: number;
    north_road: string;
    west_lane_ft: number;
    east_side: string;
    south_side: string;
  };
  levels_ft: {
    NGL: number;
    plinth_top: number;
    FFL_1: number;
    terrace_FFL: number;
    parapet_top: number;
    mumty_top: number;
    hall_roof: number;
    OHT_top: number;
  };
  wall_thickness_ft: {
    external: number;
    internal: number;
    guest_tenant_solid: number;
  };
  structure_status: string;
  columns_count: number;
  floors: FloorSpec[];
  gates: GateSpec[];
  solid_wall_ff: {
    y: number;
    x_from: number;
    x_to: number;
    note: string;
  };
  skylight_tf: {
    x: number;
    y: number;
    w: number;
    h: number;
    note: string;
  };
  stair: {
    risers_per_flight: number;
    riser_ft: number;
    tread_ft: number;
    flight_clear_ft: number;
    center_gap_ft: number;
    side_wall_ft: number;
    well_width_ft: number;
    landing_depth_ft: number;
    first_floor_landing_depth_ft: number;
    first_floor_landing_reason: string;
    total_run_ft: number;
    rise_per_floor_ft: number;
    note: string;
  };
  oht: {
    count: number;
    volume_l_each: number;
    diameter_ft: number;
    height_ft: number;
    assumed: boolean;
    mumty_roof_bounds_ft: {
      x_min: number;
      x_max: number;
      y_min: number;
      y_max: number;
    };
    tanks: OhtTankSpec[];
    location: string;
  };
  vehicles: {
    default_vehicle_id: 'brezza' | 'thar' | 'swift';
    car_bay_bounds_ft: {
      x_min: number;
      x_max: number;
      y_min: number;
      y_max: number;
    };
    pedestrian_walkway_ft: {
      x_min: number;
      x_max: number;
      y_min: number;
      y_max: number;
      width_ft: number;
      note: string;
    };
    parked_car: VehicleFootprintSpec;
    alternate_cars: VehicleFootprintSpec[];
    two_wheelers: {
      id: string;
      label: string;
      x_min: number;
      x_max: number;
      y_min: number;
      y_max: number;
    }[];
  };
  version: string;
  image_conflicts: string[];
}

export const STAIR_WELL_FT = 8 + 10 / 12; // 8'-10" = 8.833333... ft
export const CAR_BAY_W_FT = 18.25 - STAIR_WELL_FT; // 9'-5" = 9.416667... ft
export const TERRACE_OPEN_W_FT = 25 - STAIR_WELL_FT; // 16'-2" = 16.166667... ft

export const GF_WALLS_REV_G: WallRectSpec[] = [
  { id: 'gf_w_east', kind: 'external', x0: 24.25, y0: 0, x1: 25, y1: 40, note: '9" East blank neighbour boundary wall' },
  { id: 'gf_w_south', kind: 'external', x0: 0, y0: 39.25, x1: 25, y1: 40, note: '9" South blank neighbour boundary wall' },
  { id: 'gf_w_n_stair', kind: 'external', x0: 0, y0: 0, x1: STAIR_WELL_FT, y1: 0.75, note: '9" NW stair north exterior wall' },
  { id: 'gf_w_n_pier1', kind: 'external', x0: 18.0, y0: 0, x1: 19.0, y1: 0.75, note: '9" pier between Car Gate G1 & 2W Gate G2' },
  { id: 'gf_w_n_pier2', kind: 'external', x0: 24.5, y0: 0, x1: 25.0, y1: 0.75, note: '9" NE corner pier east of 2W Gate G2' },
  { id: 'gf_w_w_stair', kind: 'external', x0: 0, y0: 0, x1: 0.75, y1: 11.75, note: '9" West stair enclosure wall (north of Tenant Gate GT)' },
  { id: 'gf_w_w_mid', kind: 'external', x0: 0, y0: 14.75, x1: 0.75, y1: 16.5, note: '9" West pier between Tenant Gate GT & Owner Entry' },
  { id: 'gf_w_w_south', kind: 'external', x0: 0, y0: 19.5, x1: 0.75, y1: 40, note: '9" West living & master bedroom exterior wall' },
  { id: 'gf_w_stair_east', kind: 'external', x0: STAIR_WELL_FT - 0.75, y0: 0.75, x1: STAIR_WELL_FT, y1: 15.25, note: '9" East stair enclosure wall (x=8\'-10" edge)' },
  { id: 'gf_w_sland_south1', kind: 'internal', x0: 0.75, y0: 15.0625, x1: STAIR_WELL_FT, y1: 15.4375, note: '4.5" wall south of stair bottom landing' },
  { id: 'gf_w_entry_n1', kind: 'internal', x0: STAIR_WELL_FT, y0: 15.0625, x1: 9.05, y1: 15.4375, note: '4.5" North main entry hall jamb west of gf_d_main' },
  { id: 'gf_w_entry_n2', kind: 'internal', x0: 12.05, y0: 15.0625, x1: 15.125, y1: 15.4375, note: '4.5" North main entry hall & Mandir north wall east of gf_d_main' },
  { id: 'gf_w_car_bike', kind: 'external', x0: 18.25, y0: 0.75, x1: 19.0, y1: 7.625, note: '9" masonry divider between Car bay and 2W bay' },
  { id: 'gf_w_bath1_w', kind: 'internal', x0: 20.125, y0: 7.625, x1: 20.5, y1: 14.375, note: '4.5" Attached Bath 1 west wall' },
  { id: 'gf_w_bath1_s1', kind: 'internal', x0: 20.5, y0: 14.375, x1: 21.0, y1: 14.75, note: '4.5" Attached Bath 1 south jamb west of gf_d_bath1' },
  { id: 'gf_w_bath1_s2', kind: 'internal', x0: 23.5, y0: 14.375, x1: 24.25, y1: 14.75, note: '4.5" Attached Bath 1 south jamb east of gf_d_bath1' },
  { id: 'gf_w_bed1_w', kind: 'internal', x0: 14.9375, y0: 14.75, x1: 15.3125, y1: 23.375, note: '4.5" Bed 1 west / Living & Mandir backing partition' },
  { id: 'gf_w_bed1_s1', kind: 'internal', x0: 15.125, y0: 23.1875, x1: 15.5, y1: 23.5625, note: '4.5" Bed 1 south jamb west of gf_d_bed1' },
  { id: 'gf_w_bed1_s2', kind: 'internal', x0: 18.5, y0: 23.1875, x1: 24.25, y1: 23.5625, note: '4.5" Bed 1 south wall east of gf_d_bed1' },
  { id: 'gf_w_south_z1', kind: 'internal', x0: 0.75, y0: 26.1875, x1: 7.5, y1: 26.5625, note: '4.5" Master north wall west of gf_d_master' },
  { id: 'gf_w_south_z2', kind: 'internal', x0: 10.5, y0: 26.1875, x1: 12.0, y1: 26.5625, note: '4.5" Master / Bath 2 pier between gf_d_master & gf_d_bath2' },
  { id: 'gf_w_south_z3', kind: 'internal', x0: 14.5, y0: 26.1875, x1: 15.5, y1: 26.5625, note: '4.5" Bath 2 north jamb east of gf_d_bath2' },
  { id: 'gf_w_master_e', kind: 'internal', x0: 11.0625, y0: 26.375, x1: 11.4375, y1: 37.375, note: '4.5" Master east / Bath 2 & OTS west partition' },
  { id: 'gf_w_ots_n', kind: 'internal', x0: 11.25, y0: 33.8125, x1: 15.5, y1: 34.1875, note: '4.5" Bath 2 / OTS separation wall' },
  { id: 'gf_w_kit_w1', kind: 'internal', x0: 15.3125, y0: 26.375, x1: 15.6875, y1: 34.2, note: '4.5" Kitchen west wall north of gf_d_ots' },
  { id: 'gf_w_kit_w2', kind: 'internal', x0: 15.3125, y0: 36.7, x1: 15.6875, y1: 37.375, note: '4.5" Kitchen west jamb south of gf_d_ots' },
  { id: 'gf_w_kit_e', kind: 'internal', x0: 22.5625, y0: 26.375, x1: 22.9375, y1: 37.375, note: '4.5" Kitchen east partition' },
  { id: 'gf_w_master_s', kind: 'internal', x0: 0.75, y0: 37.1875, x1: 11.25, y1: 37.5625, note: '4.5" Master south wall' },
  { id: 'gf_w_ots_s', kind: 'internal', x0: 11.25, y0: 36.8125, x1: 15.5, y1: 37.1875, note: '4.5" OTS south wall' },
  { id: 'gf_w_kit_s', kind: 'internal', x0: 15.5, y0: 37.1875, x1: 22.75, y1: 37.5625, note: '4.5" Kitchen south wall' },
];

export const FF_WALLS_REV_G: WallRectSpec[] = [
  { id: 'ff_w_east', kind: 'external', x0: 24.25, y0: 0, x1: 25, y1: 40, note: '9" East blank neighbour boundary wall' },
  { id: 'ff_w_south', kind: 'external', x0: 0, y0: 39.25, x1: 25, y1: 40, note: '9" South blank neighbour boundary wall' },
  { id: 'ff_w_n_stair', kind: 'external', x0: 0, y0: 0, x1: STAIR_WELL_FT, y1: 0.75, note: '9" NW stair north exterior wall' },
  { id: 'ff_w_n_east', kind: 'external', x0: 18.25, y0: 0, x1: 25, y1: 0.75, note: '9" FF North exterior wall east of North Balcony' },
  { id: 'ff_w_w_north', kind: 'external', x0: 0, y0: 0, x1: 0.75, y1: 17.25, note: '9" West exterior stair & shared landing wall' },
  { id: 'ff_w_w_south', kind: 'external', x0: 0, y0: 26.25, x1: 0.75, y1: 40, note: '9" West 1BHK bedroom exterior wall' },
  { id: 'ff_w_stair_east', kind: 'external', x0: STAIR_WELL_FT - 0.75, y0: 0.75, x1: STAIR_WELL_FT, y1: 11.75, note: '9" East stair shaft enclosure wall' },
  { id: 'ff_w_guest_n1', kind: 'internal', x0: STAIR_WELL_FT, y0: 3.3125, x1: 10.5, y1: 3.6875, note: '4.5" Guest north wall west of SD1' },
  { id: 'ff_w_guest_n2', kind: 'internal', x0: 16.5, y0: 3.3125, x1: 18.25, y1: 3.6875, note: '4.5" Guest north wall east of SD1' },
  { id: 'ff_w_wbal_e1', kind: 'internal', x0: 3.0625, y0: 17.25, x1: 3.4375, y1: 18.75, note: '4.5" Recessed West balcony jamb north of SD1' },
  { id: 'ff_w_wbal_e2', kind: 'internal', x0: 3.0625, y0: 24.75, x1: 3.4375, y1: 26.375, note: '4.5" Recessed West balcony jamb south of SD1' },
  { id: 'ff_w_solid_sep', kind: 'guest_tenant_solid', x0: STAIR_WELL_FT, y0: 14.875, x1: 24.25, y1: 15.625, note: '9" SOLID Guest/Tenant separation wall at y=15.25 (0 doors)' },
  { id: 'ff_w_land_e1', kind: 'internal', x0: STAIR_WELL_FT - 0.1875, y0: 11.75, x1: STAIR_WELL_FT + 0.1875, y1: 12.0, note: '4.5" Shared landing / Guest jamb north of ff_d_guest' },
  { id: 'ff_w_land_e2', kind: 'internal', x0: STAIR_WELL_FT - 0.1875, y0: 14.75, x1: STAIR_WELL_FT + 0.1875, y1: 15.25, note: '4.5" Shared landing / Guest jamb south of ff_d_guest' },
  { id: 'ff_w_1bhk_n1', kind: 'internal', x0: 3.25, y0: 17.0625, x1: 5.2, y1: 17.4375, note: '4.5" 1BHK entry wall west of ff_d_1bhk' },
  { id: 'ff_w_1bhk_n2', kind: 'internal', x0: 8.2, y0: 17.0625, x1: STAIR_WELL_FT, y1: 17.4375, note: '4.5" 1BHK entry wall east of ff_d_1bhk' },
  { id: 'ff_w_guest_e1', kind: 'internal', x0: 18.0625, y0: 0.75, x1: 18.4375, y1: 10.8, note: '4.5" Guest / AC & Tea partition' },
  { id: 'ff_w_guest_e2', kind: 'internal', x0: 18.0625, y0: 14.5, x1: 18.4375, y1: 15.0, note: '4.5" Guest / Tea partition south stub' },
  { id: 'ff_w_gbath_w', kind: 'internal', x0: 20.3125, y0: 3.5, x1: 20.6875, y1: 10.5, note: '4.5" Guest Bath west partition' },
  { id: 'ff_w_gbath_s1', kind: 'internal', x0: 18.25, y0: 10.3125, x1: 21.0, y1: 10.6875, note: '4.5" Guest Bath south wall west of ff_d_gbath' },
  { id: 'ff_w_gbath_s2', kind: 'internal', x0: 23.5, y0: 10.3125, x1: 24.25, y1: 10.6875, note: '4.5" Guest Bath south wall east of ff_d_gbath' },
  { id: 'ff_w_ac_e', kind: 'internal', x0: 22.5625, y0: 0.75, x1: 22.9375, y1: 3.5, note: '4.5" AC nook east partition' },
  { id: 'ff_w_tea_e', kind: 'internal', x0: 22.5625, y0: 10.5, x1: 22.9375, y1: 15.0, note: '4.5" Tea alcove east partition' },
  { id: 'ff_w_store_w1', kind: 'internal', x0: 18.0625, y0: 15.5, x1: 18.4375, y1: 18.2, note: '4.5" Store room west wall north of ff_d_store' },
  { id: 'ff_w_store_w2', kind: 'internal', x0: 18.0625, y0: 21.2, x1: 18.4375, y1: 23.125, note: '4.5" Store room west wall south of ff_d_store' },
  { id: 'ff_w_store_s', kind: 'internal', x0: 18.25, y0: 22.9375, x1: 24.25, y1: 23.3125, note: '4.5" Store room south wall' },
  { id: 'ff_w_south_z1', kind: 'internal', x0: 0.75, y0: 26.1875, x1: 7.5, y1: 26.5625, note: '4.5" 1BHK Bed north wall west of ff_d_bed' },
  { id: 'ff_w_south_z2', kind: 'internal', x0: 10.5, y0: 26.1875, x1: 12.0, y1: 26.5625, note: '4.5" 1BHK Bed / Bath pier' },
  { id: 'ff_w_south_z3', kind: 'internal', x0: 14.5, y0: 26.1875, x1: 15.5, y1: 26.5625, note: '4.5" 1BHK Bath jamb east of ff_d_bath' },
  { id: 'ff_w_bed_e', kind: 'internal', x0: 11.0625, y0: 26.375, x1: 11.4375, y1: 37.375, note: '4.5" 1BHK Bed east partition' },
  { id: 'ff_w_ots_n', kind: 'internal', x0: 11.25, y0: 33.8125, x1: 15.5, y1: 34.1875, note: '4.5" 1BHK Bath / OTS partition' },
  { id: 'ff_w_kit_w1', kind: 'internal', x0: 15.3125, y0: 26.375, x1: 15.6875, y1: 34.2, note: '4.5" 1BHK Kitchen west wall north of ff_d_ots' },
  { id: 'ff_w_kit_w2', kind: 'internal', x0: 15.3125, y0: 36.7, x1: 15.6875, y1: 37.375, note: '4.5" 1BHK Kitchen west jamb south of ff_d_ots' },
  { id: 'ff_w_kit_e', kind: 'internal', x0: 22.5625, y0: 26.375, x1: 22.9375, y1: 37.375, note: '4.5" 1BHK Kitchen east partition' },
  { id: 'ff_w_bed_s', kind: 'internal', x0: 0.75, y0: 37.1875, x1: 11.25, y1: 37.5625, note: '4.5" 1BHK Bed south wall' },
  { id: 'ff_w_ots_s', kind: 'internal', x0: 11.25, y0: 36.8125, x1: 15.5, y1: 37.1875, note: '4.5" OTS south wall' },
  { id: 'ff_w_kit_s', kind: 'internal', x0: 15.5, y0: 37.1875, x1: 22.75, y1: 37.5625, note: '4.5" 1BHK Kitchen south wall' },
];

export const TF_WALLS_REV_G: WallRectSpec[] = [
  { id: 'tf_w_mumty_n', kind: 'external', x0: 0, y0: 0, x1: STAIR_WELL_FT, y1: 0.75, note: '9" Mumty north exterior wall' },
  { id: 'tf_w_mumty_w', kind: 'external', x0: 0, y0: 0.75, x1: 0.75, y1: 15.25, note: '9" Mumty west exterior wall' },
  { id: 'tf_w_mumty_e', kind: 'external', x0: STAIR_WELL_FT - 0.75, y0: 0.75, x1: STAIR_WELL_FT, y1: 15.25, note: '9" Mumty east wall' },
  { id: 'tf_w_mumty_s1', kind: 'external', x0: 0.75, y0: 14.5, x1: 2.9, y1: 15.25, note: '9" Mumty south wall west of tf_d_mumty' },
  { id: 'tf_w_mumty_s2', kind: 'external', x0: 5.9, y0: 14.5, x1: STAIR_WELL_FT - 0.75, y1: 15.25, note: '9" Mumty south wall east of tf_d_mumty' },
  { id: 'tf_w_east', kind: 'external', x0: 24.25, y0: 0, x1: 25, y1: 40, note: '9" East blank neighbour boundary wall' },
  { id: 'tf_p_north', kind: 'parapet', x0: STAIR_WELL_FT, y0: 0, x1: 24.25, y1: 0.5, note: '6" North terrace parapet curb' },
  { id: 'tf_p_west', kind: 'parapet', x0: 0, y0: 15.25, x1: 0.5, y1: 26.375, note: '6" West terrace parapet curb' },
  { id: 'tf_w_w_studio', kind: 'external', x0: 0, y0: 26.375, x1: 0.75, y1: 40, note: '9" Terrace Studio west exterior wall' },
  { id: 'tf_w_south', kind: 'external', x0: 0, y0: 39.25, x1: 25, y1: 40, note: '9" South blank neighbour boundary wall' },
  { id: 'tf_w_studio_n1', kind: 'external', x0: 0.75, y0: 26.0, x1: 5.0, y1: 26.75, note: '9" Studio north exterior wall west of SD1' },
  { id: 'tf_w_studio_n2', kind: 'external', x0: 10.6, y0: 26.0, x1: 12.0, y1: 26.75, note: '9" Studio / Bath north pier between SD1 & tf_d_bath' },
  { id: 'tf_w_studio_n3', kind: 'external', x0: 14.5, y0: 26.0, x1: 15.5, y1: 26.75, note: '9" Terrace Bath north jamb east of tf_d_bath' },
  { id: 'tf_w_studio_e', kind: 'internal', x0: 11.0625, y0: 26.375, x1: 11.4375, y1: 37.375, note: '4.5" Studio east partition' },
  { id: 'tf_w_ots_n', kind: 'internal', x0: 11.25, y0: 33.8125, x1: 15.5, y1: 34.1875, note: '4.5" Terrace Bath / OTS wall' },
  { id: 'tf_w_bar_w', kind: 'internal', x0: 15.3125, y0: 26.375, x1: 15.6875, y1: 37.375, note: '4.5" Covered Roof Bar west wall' },
  { id: 'tf_w_bar_e', kind: 'internal', x0: 22.5625, y0: 26.375, x1: 22.9375, y1: 37.375, note: '4.5" Covered Roof Bar east wall' },
  { id: 'tf_w_studio_s', kind: 'internal', x0: 0.75, y0: 37.1875, x1: 11.25, y1: 37.5625, note: '4.5" Studio south wall' },
  { id: 'tf_w_ots_s', kind: 'internal', x0: 11.25, y0: 36.8125, x1: 15.5, y1: 37.1875, note: '4.5" OTS south wall' },
  { id: 'tf_w_bar_s', kind: 'internal', x0: 15.5, y0: 37.1875, x1: 22.75, y1: 37.5625, note: '4.5" Covered Roof Bar south wall' },
];

const RAW_GEOMETRY_REV_G = {
  project: '25 x 40 ft NW corner residence, Bhagalpur, Bihar (Rev G.7, Batch B.3)',
  units: 'feet, origin at NW plot corner; x = east, y = south, z = up from NGL (0 ft)',
  plot: {
    width_ft: 25,
    depth_ft: 40,
    north_road: 'north edge, width to confirm (3.7 m claimed)',
    west_lane_ft: 10,
    east_side: 'blank neighbour wall',
    south_side: 'blank neighbour wall',
  },
  levels_ft: {
    NGL: 0,
    plinth_top: 2.5,
    FFL_1: 12.5,
    terrace_FFL: 22.5,
    parapet_top: 26.0,
    mumty_top: 31.0,
    hall_roof: 32.5,
    OHT_top: 36.5,
  },
  wall_thickness_ft: {
    external: 0.75,
    internal: 0.375,
    guest_tenant_solid: 0.75,
  },
  structure_status: 'TODO_STRUCTURE — Column layout pending structural engineer.',
  columns_count: 0,
  floors: [
    {
      key: 'gf' as const,
      label: 'Ground floor',
      level: 'Plinth +2′-6″, FFL ±0′-0″ NGL',
      walls: GF_WALLS_REV_G,
      rooms: [
        {
          id: 'g_stair',
          name: 'Staircase shaft (NW)',
          x_ft: 0,
          y_ft: 0,
          w_ft: STAIR_WELL_FT,
          h_ft: 11.75,
          kind: 'stair',
          source: '8′-10″ × 11′-9″ flights + 3′-6″ mid-landing (matches FF & TF shaft opening; F1/Batch A)',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_sland',
          name: 'Stair bottom landing',
          x_ft: 0,
          y_ft: 11.75,
          w_ft: STAIR_WELL_FT,
          h_ft: 3.5,
          kind: 'circ',
          source: '8′-10″ × 3′-6″ bottom stair landing (accessed via West Tenant Stair Gate GT at y=11′-9″..14′-9″; Batch B Part 0.1, D13)',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_car',
          name: 'Car parking bay',
          x_ft: STAIR_WELL_FT,
          y_ft: 0,
          w_ft: CAR_BAY_W_FT,
          h_ft: 14.75,
          kind: 'car',
          source: '9′-5″ × 14′-9″ (adjusted from 11′-3″ to accommodate 8′-10″ stair well; OPEN)',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_bike',
          name: 'Bullet + Activa bay',
          x_ft: 19.125,
          y_ft: 0,
          w_ft: 5.875,
          h_ft: 7.625,
          kind: 'car',
          source: '5′-10.5″ × 7′-7.5″ on image',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_bath1',
          name: 'Attached bath 1',
          x_ft: 20.5,
          y_ft: 7.625,
          w_ft: 4.5,
          h_ft: 6.75,
          kind: 'wet',
          source: '4′-6″ × 6′-9″ on image',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_entry',
          name: 'North main entry hall',
          x_ft: 0,
          y_ft: 15.25,
          w_ft: 12.125,
          h_ft: 3.0,
          kind: 'circ',
          source: '12′-1.5″ × 3′-0″ deep (shifted south to y=15′-3″ for 3′-6″ stair landing; twin-leaf 2×1′-6″ main door swings inward 1′-6″, leaving 0.00 ft car-bay intrusion; OPEN D17)',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_mandir',
          name: 'Mandir (North-Center)',
          x_ft: 12.125,
          y_ft: 15.25,
          w_ft: 3.0,
          h_ft: 3.0,
          kind: 'pooja',
          source: '3′-0″ × 3′-0″ pooja alcove (shifted south to y=15′-3″; backs internal g_bed1 partition at x=15′-1½″ and opens West; D8/D13)',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_liv',
          name: 'Living + dining',
          x_ft: 0,
          y_ft: 18.25,
          w_ft: 15.125,
          h_ft: 8.125,
          kind: 'living',
          source: '15′-1.5″ × 8′-1.5″ (122.9 sq ft; g_ext merged cleanly; wall between living & bedroom 1 retained; F5)',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_bed1',
          name: 'Bedroom 1 (queen)',
          x_ft: 15.125,
          y_ft: 14.75,
          w_ft: 9.875,
          h_ft: 8.625,
          kind: 'bed',
          source: '9′-10.5″ × 8′-7.5″ on image',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_pass',
          name: 'Passage',
          x_ft: 15.125,
          y_ft: 23.375,
          w_ft: 9.875,
          h_ft: 3.0,
          kind: 'circ',
          source: '9′-10.5″ × 3′-0″ clear passage (west open approach included in g_liv)',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_master',
          name: 'Master bedroom SW (king)',
          x_ft: 0,
          y_ft: 26.375,
          w_ft: 11.25,
          h_ft: 11,
          kind: 'bed',
          source: '11′-3″ × 11′-0″ on image',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_bath2',
          name: 'Common bath 2',
          x_ft: 11.25,
          y_ft: 26.375,
          w_ft: 4.25,
          h_ft: 7.625,
          kind: 'wet',
          source: '4′-3″ × 7′-7.5″ on image',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_ots',
          name: 'OTS wash shaft',
          x_ft: 11.25,
          y_ft: 34,
          w_ft: 4.25,
          h_ft: 3,
          kind: 'vent',
          source: '4′-3″ × 3′-0″ on image',
          wall_height_ft: 9.5,
        },
        {
          id: 'g_kit',
          name: 'Kitchen (SE)',
          x_ft: 15.5,
          y_ft: 26.375,
          w_ft: 7.25,
          h_ft: 11,
          kind: 'wet',
          source: '7′-3″ × 11′-0″ on image',
          wall_height_ft: 9.5,
        },
        { id: 'g_res_s', name: 'Unassigned (south of master)', x_ft: 0, y_ft: 37.375, w_ft: 11.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_k', name: 'Unassigned (south of kitchen)', x_ft: 15.5, y_ft: 37.375, w_ft: 7.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_e', name: 'Unassigned (kitchen east)', x_ft: 22.75, y_ft: 26.375, w_ft: 2.25, h_ft: 13.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_o', name: 'Unassigned (south of OTS)', x_ft: 11.25, y_ft: 37, w_ft: 4.25, h_ft: 3, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_w', name: 'Unassigned (car/bike wall)', x_ft: 18.25, y_ft: 0, w_ft: 0.875, h_ft: 7.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_b', name: 'Unassigned (bath 1 west)', x_ft: 18.25, y_ft: 7.625, w_ft: 2.25, h_ft: 7.125, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'g_res_n', name: 'Unassigned (north entry wall/apron strip)', x_ft: STAIR_WELL_FT, y_ft: 14.75, w_ft: 15.125 - STAIR_WELL_FT, h_ft: 0.5, kind: 'residual', source: 'not labelled (car bay 14.75 to shifted g_entry/g_mandir 15.25)', wall_height_ft: 0 },
      ],
    },
    {
      key: 'ff' as const,
      label: 'First floor',
      level: 'FFL +12′-6″',
      walls: FF_WALLS_REV_G,
      rooms: [
        {
          id: 'f_stair',
          name: 'Staircase shaft (NW)',
          x_ft: 0,
          y_ft: 0,
          w_ft: STAIR_WELL_FT,
          h_ft: 11.75,
          kind: 'stair',
          source: '8′-10″ × 11′-9″ opening aligned identically over GF & below TF stair shafts',
          wall_height_ft: 9.5,
        },
        {
          id: 'f_land',
          name: 'Shared landing',
          x_ft: 0,
          y_ft: 11.75,
          w_ft: STAIR_WELL_FT,
          h_ft: 5.5,
          kind: 'circ',
          source: '8′-10″ × 5′-6″ landing (≥3′-6″ clear; absorbs f_res_l gap)',
          wall_height_ft: 9.5,
        },
        {
          id: 'f_nbal',
          name: 'North balcony',
          x_ft: STAIR_WELL_FT,
          y_ft: 0,
          w_ft: CAR_BAY_W_FT,
          h_ft: 3.5,
          kind: 'bal',
          source: '9′-5″ × 3′-6″ (adjusted for 8′-10″ stair well)',
          wall_height_ft: 3.5,
        },
        { id: 'f_ac', name: 'AC / utility nook', x_ft: 18.25, y_ft: 0, w_ft: 4.5, h_ft: 3.5, kind: 'util', source: '4′-6″ × 3′-6″ on image', wall_height_ft: 9.5 },
        {
          id: 'f_guest',
          name: 'Guest bedroom (king)',
          x_ft: STAIR_WELL_FT,
          y_ft: 3.5,
          w_ft: CAR_BAY_W_FT,
          h_ft: 11.75,
          kind: 'bed',
          source: '11′-9″ × 9′-5″ (adjusted from 11′-3″ width for 8′-10″ stair well)',
          wall_height_ft: 9.5,
        },
        { id: 'f_gbath', name: 'Attached guest bath', x_ft: 20.5, y_ft: 3.5, w_ft: 4.5, h_ft: 7, kind: 'wet', source: '4′-6″ × 7′-0″ on image', wall_height_ft: 9.5 },
        { id: 'f_tea', name: 'Tea / wardrobe', x_ft: 18.25, y_ft: 10.5, w_ft: 4.5, h_ft: 4.5, kind: 'store', source: '4′-6″ × 4′-6″ on image', wall_height_ft: 9.5 },
        {
          id: 'f_tentry',
          name: '1BHK wardrobe / TV foyer',
          x_ft: STAIR_WELL_FT,
          y_ft: 15.5,
          w_ft: CAR_BAY_W_FT,
          h_ft: 1.75,
          kind: 'circ',
          source: '9′-5″ × 1′-9″ open foyer north of living (1BHK entry door relocated to shared landing y=17′-3″)',
          wall_height_ft: 9.5,
        },
        { id: 'f_store', name: 'Owner store room', x_ft: 18.25, y_ft: 15.5, w_ft: 6.75, h_ft: 7.625, kind: 'store', source: 'Image says 8′-0″ × 7′-7.5″; only 6′-9″ fits', wall_height_ft: 9.5 },
        { id: 'f_wbal', name: 'Recessed west balcony', x_ft: 0, y_ft: 17.25, w_ft: 3.25, h_ft: 9, kind: 'bal', source: 'Image says 3′-3″ × 12′-0″; only 9′-0″ fits', wall_height_ft: 3.5 },
        { id: 'f_tliv', name: '1BHK living + dining', x_ft: 3.25, y_ft: 17.25, w_ft: 15, h_ft: 9.125, kind: 'living', source: 'Image says 11′-6″ × 11′-0″ (154 sq ft incl. throat); dimensions as fitted', wall_height_ft: 9.5 },
        { id: 'f_throat', name: 'Kitchen throat (3′-0″)', x_ft: 18.25, y_ft: 23.125, w_ft: 6.75, h_ft: 3.25, kind: 'circ', source: '3′-0″ throat on image', wall_height_ft: 9.5 },
        { id: 'f_bed', name: '1BHK bedroom SW (king)', x_ft: 0, y_ft: 26.375, w_ft: 11.25, h_ft: 11, kind: 'bed', source: '11′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 'f_bath', name: '1BHK bath', x_ft: 11.25, y_ft: 26.375, w_ft: 4.25, h_ft: 7.625, kind: 'wet', source: '4′-3″ × 7′-7.5″ on image', wall_height_ft: 9.5 },
        { id: 'f_ots', name: 'OTS wash shaft', x_ft: 11.25, y_ft: 34, w_ft: 4.25, h_ft: 3, kind: 'vent', source: '4′-3″ × 3′-0″ on image', wall_height_ft: 9.5 },
        { id: 'f_kit', name: '1BHK kitchen (SE)', x_ft: 15.5, y_ft: 26.375, w_ft: 7.25, h_ft: 11, kind: 'wet', source: '7′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 'f_res_s', name: 'Unassigned (south of bedroom)', x_ft: 0, y_ft: 37.375, w_ft: 11.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_k', name: 'Unassigned (south of kitchen)', x_ft: 15.5, y_ft: 37.375, w_ft: 7.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_e', name: 'Unassigned (kitchen east)', x_ft: 22.75, y_ft: 26.375, w_ft: 2.25, h_ft: 13.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_o', name: 'Unassigned (south of OTS)', x_ft: 11.25, y_ft: 37, w_ft: 4.25, h_ft: 3, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_a', name: 'Unassigned (AC nook east)', x_ft: 22.75, y_ft: 0, w_ft: 2.25, h_ft: 3.5, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_g', name: 'Unassigned (guest bath west)', x_ft: 18.25, y_ft: 3.5, w_ft: 2.25, h_ft: 7, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 'f_res_t', name: 'Unassigned (tea east)', x_ft: 22.75, y_ft: 10.5, w_ft: 2.25, h_ft: 4.75, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
      ],
    },
    {
      key: 'tf' as const,
      label: 'Terrace floor',
      level: 'FFL +22′-6″',
      walls: TF_WALLS_REV_G,
      rooms: [
        {
          id: 't_mumty',
          name: 'Stair mumty shaft (NW) + OHT',
          x_ft: 0,
          y_ft: 0,
          w_ft: STAIR_WELL_FT,
          h_ft: 11.75,
          kind: 'stair',
          source: '8′-10″ × 11′-9″ shaft opening aligned with GF/FF; two 1,000 L tanks on mumty roof slab at (4.42, 3.0) & (4.42, 7.5)',
          wall_height_ft: 9.5,
        },
        {
          id: 't_mland',
          name: 'Mumty top landing',
          x_ft: 0,
          y_ft: 11.75,
          w_ft: STAIR_WELL_FT,
          h_ft: 3.5,
          kind: 'circ',
          source: '8′-10″ × 3′-6″ enclosed top landing inside mumty before terrace door (y=15′-3″; Batch B Part 0.1)',
          wall_height_ft: 9.5,
        },
        {
          id: 't_entry',
          name: 'Terrace entry',
          x_ft: 0,
          y_ft: 15.25,
          w_ft: STAIR_WELL_FT,
          h_ft: 2.0,
          kind: 'open',
          source: '8′-10″ × 2′-0″ open landing (moved to y=15.25; continuous with t_west southwards)',
          wall_height_ft: 3.5,
        },
        {
          id: 't_open',
          name: 'Open north & central terrace',
          x_ft: STAIR_WELL_FT,
          y_ft: 0,
          w_ft: TERRACE_OPEN_W_FT,
          h_ft: 26.375,
          kind: 'open',
          source: '26′-4.5″ × 16′-2″ (426 sq ft open north + central terrace)',
          wall_height_ft: 3.5,
        },
        {
          id: 't_west',
          name: 'Open west terrace',
          x_ft: 0,
          y_ft: 17.25,
          w_ft: STAIR_WELL_FT,
          h_ft: 9.125,
          kind: 'open',
          source: 'Planters, open to sky (9′-1.5″ × 8′-10″)',
          wall_height_ft: 3.5,
        },
        { id: 't_studio', name: 'Terrace hall / studio SW (queen)', x_ft: 0, y_ft: 26.375, w_ft: 11.25, h_ft: 11, kind: 'bed', source: '11′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 't_bath', name: 'Terrace bath', x_ft: 11.25, y_ft: 26.375, w_ft: 4.25, h_ft: 7.625, kind: 'wet', source: '4′-3″ × 7′-7.5″ on image', wall_height_ft: 9.5 },
        { id: 't_ots', name: 'OTS shaft hood', x_ft: 11.25, y_ft: 34, w_ft: 4.25, h_ft: 3, kind: 'vent', source: '4′-3″ × 3′-0″ on image', wall_height_ft: 9.5 },
        { id: 't_bar', name: 'Bar / future kitchenette SE', x_ft: 15.5, y_ft: 26.375, w_ft: 7.25, h_ft: 11, kind: 'wet', source: '7′-3″ × 11′-0″ on image', wall_height_ft: 9.5 },
        { id: 't_res_s', name: 'Unassigned (south of studio)', x_ft: 0, y_ft: 37.375, w_ft: 11.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 't_res_k', name: 'Unassigned (south of bar)', x_ft: 15.5, y_ft: 37.375, w_ft: 7.25, h_ft: 2.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 't_res_e', name: 'Unassigned (bar east)', x_ft: 22.75, y_ft: 26.375, w_ft: 2.25, h_ft: 13.625, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
        { id: 't_res_o', name: 'Unassigned (south of OTS)', x_ft: 11.25, y_ft: 37, w_ft: 4.25, h_ft: 3, kind: 'residual', source: 'not labelled', wall_height_ft: 0 },
      ],
    },
  ],
  gates: [
    { name: 'Car gate', edge: 'north' as const, x_from: 9.0, x_to: 18.0, note: "9'-0\" sliding MS, 5.5 ft high (narrowed for 9'-5\" car bay)" },
    { name: '2W gate', edge: 'north' as const, x_from: 19.0, x_to: 24.5, note: "5'-0\" swing/sliding MS, 5.5 ft high" },
    { name: 'Owner west entry', edge: 'west' as const, y_from: 16.5, y_to: 19.5, note: "3'-0\" gate/door (shifted north jamb 16.75->16.50 to match 3'-0\" spec)" },
  ],
  solid_wall_ff: {
    y: 15.25,
    x_from: STAIR_WELL_FT,
    x_to: 25,
    note: '9-inch solid, no door (starts at x=8′-10″ east wall of stair well)',
  },
  skylight_tf: {
    x: 12.25,
    y: 19.5,
    w: 3,
    h: 3,
    note: 'Raised ~9 in curb over 1BHK dining; position approximate on image',
  },
  stair: {
    risers_per_flight: 9,
    riser_ft: 10 / 18,
    tread_ft: 10 / 12,
    flight_clear_ft: 3.5,
    center_gap_ft: 4 / 12,
    side_wall_ft: 0.75,
    well_width_ft: STAIR_WELL_FT,
    landing_depth_ft: 3.5,
    first_floor_landing_depth_ft: 5.5,
    first_floor_landing_reason:
      'First-floor shared landing (f_land, y=11.75..17.25) serves as dual-unit circulation foyer for Guest Bedroom entry and outward-swinging 1BHK entry door (DECIDED, D16).',
    total_run_ft: 11.75,
    rise_per_floor_ft: 10,
    note: 'dog-leg, 8′-10″ well = 2×3′-6″ clear flights + 4″ center gap + 2×9″ walls; 3′-6″ GF/mid/TF stair landings; 5′-6″ FF shared landing exception',
  },
  oht: {
    count: 2,
    volume_l_each: 1000,
    diameter_ft: 4.5,
    height_ft: 4.5,
    assumed: true,
    mumty_roof_bounds_ft: {
      x_min: 0,
      x_max: STAIR_WELL_FT,
      y_min: 0,
      y_max: 11.75,
    },
    tanks: [
      { id: 'OHT_01', cx_ft: 4.42, cy_ft: 3.0, diameter_ft: 4.5, height_ft: 4.5, assumed: true },
      { id: 'OHT_02', cx_ft: 4.42, cy_ft: 7.5, diameter_ft: 4.5, height_ft: 4.5, assumed: true },
    ],
    location:
      'NW stair mumty roof slab (+31′-0″ over 0..8′-10″ × 0..11′-9″ shaft, OHT top +35′-6″, screen +36′-6″; diameter 4.5 ft & height 4.5 ft ASSUMED; Vastu deviation)',
  },
  vehicles: {
    default_vehicle_id: 'brezza' as const,
    car_bay_bounds_ft: {
      x_min: STAIR_WELL_FT,
      x_max: 18.25,
      y_min: 0,
      y_max: 14.75,
    },
    pedestrian_walkway_ft: {
      x_min: STAIR_WELL_FT,
      x_max: 10.8333,
      y_min: 0,
      y_max: 15.25,
      width_ft: 10.8333 - STAIR_WELL_FT,
      note: '2′-0″ (2.00 ft) West side aisle along parked Brezza widening behind rear bumper (1′-11″ clear to gf_d_main); balances 1′-6″ (18.0″) East passenger door clearance inside 9′-5″ bay (OPEN D17)',
    },
    parked_car: {
      id: 'brezza' as const,
      label: 'Maruti Brezza (5′-11″ × 13′-1″)',
      width_ft: 5.9167,
      length_ft: 13.0833,
      x_min: 10.8333,
      x_max: 16.75,
      y_min: 0.25,
      y_max: 13.3333,
      cx_ft: 13.7917,
      cy_ft: 6.7917,
      rear_to_car_bay_line_ft: 1.4167,
      rear_to_entry_wall_face_ft: 1.7292,
      rear_to_entry_wall_ft: 1.9167,
      west_walkway_ft: 2.0,
      east_passenger_clearance_ft: 1.5,
    },
    alternate_cars: [
      {
        id: 'thar' as const,
        label: 'Mahindra Thar (6′-0″ × 13′-1″)',
        width_ft: 6.0,
        length_ft: 13.0833,
        x_min: 10.75,
        x_max: 16.75,
        y_min: 0.25,
        y_max: 13.3333,
        cx_ft: 13.75,
        cy_ft: 6.7917,
        rear_to_car_bay_line_ft: 1.4167,
        rear_to_entry_wall_face_ft: 1.7292,
        rear_to_entry_wall_ft: 1.9167,
        west_walkway_ft: 1.9167,
        east_passenger_clearance_ft: 1.5,
      },
      {
        id: 'swift' as const,
        label: 'Maruti Swift (5′-8″ × 12′-8″)',
        width_ft: 5.6667,
        length_ft: 12.6667,
        x_min: 10.9167,
        x_max: 16.5833,
        y_min: 0.25,
        y_max: 12.9167,
        cx_ft: 13.75,
        cy_ft: 6.5833,
        rear_to_car_bay_line_ft: 1.8333,
        rear_to_entry_wall_face_ft: 2.1458,
        rear_to_entry_wall_ft: 2.3333,
        west_walkway_ft: 2.0833,
        east_passenger_clearance_ft: 1.6667,
      },
    ],
    two_wheelers: [
      { id: 'bullet', label: 'Royal Enfield Bullet', x_min: 19.55, x_max: 22.05, y_min: 0.5, y_max: 7.33 },
      { id: 'activa', label: 'Honda Activa', x_min: 22.25, x_max: 24.45, y_min: 0.8, y_max: 6.6 },
    ],
  },
  version:
    'Rev G.7 — Batch B.3 (JSON Wall Geometry & Unplugged Net Clear Area Reconciliation)',
  image_conflicts: [
    'Stair well widened 7′-0″ → 8′-10″ (flights/openings aligned at y=0..11′-9″ across GF, FF, TF with 3′-6″ GF/TF stair landings y=11′-9″..15′-3″ and 5′-6″ FF shared landing y=11′-9″..17′-3″); car bay narrowed 11′-3″ → 9′-5″ (OPEN, D1, D13, D16).',
    'Guest bedroom (f_guest) narrowed 11′-3″ → 9′-5″ (132.2 → 110.6 sq ft gross) and North balcony (f_nbal) narrowed 11′-3″ → 9′-5″ (39.4 → 33.0 sq ft gross) due to 8′-10″ stair well widening (OPEN, D10).',
    'Guest bedroom door ff_d_guest modeled at 2′-9″ × 7′-0″ (D1a) vs 3′-0″ internal door spec due to 3′-1½″ pier length between stair flight and solid wall + 6″ Guest Almirah swing margin (OPEN, D18).',
    'GF North main door gf_d_main uses twin-leaf 3′-0″ (2×1′-6″) inward-swinging double door (0.00 ft porch projection); parked Brezza placed at x=10.83..16.75, y=0.25..13.33 providing 1′-6″ (18.0″) East passenger door clearance, 2′-0″ (24.0″) West driver/side aisle, 1′-5″ (17.0″) rear gap to car bay line (y=14.75), and 1′-11″ (23.0″) to door centerline (y=15.25) inside 9′-5″ bay (OPEN, D17 pending client confirmation).',
    'FF shared landing 5′-6″ serves as sole separation between Guest & 1BHK across x=0..8′-10″ (OPEN, D4 & D12).',
    'Owner west entry restored to 3′-0″ (y=16′-6″..19′-6″) resolving source y=16.75..19.5 (2′-9″) vs "3′-0″ door" text conflict (DECIDED, D11).',
    'Owner store room printed 8′-0″ × 7′-7.5″; only 6′-9″ fits east of the 1BHK. Used 6′-9″ × 7′-7.5″ (OPEN, D6).',
    'West balcony printed 3′-3″ × 12′-0″; only 9′-0″ fits before the SW bedroom. Used 3′-3″ × 9′-0″ (OPEN, D6).',
    'Ground living printed 13′-3″ × 12′-0″; fits as 15′-1.5″ × 8′-1.5″ (122.9 sq ft gross) after merging g_ext sliver and keeping wall to Bedroom 1 (DECIDED/OPEN, D5 & D6).',
    '1BHK living printed 11′-6″ × 11′-0″ (154 sq ft incl. throat and foyer); fits as 15′-0″ × 9′-1.5″ including dining (OPEN, D6).',
    'North elevation printed with NW stair tower on the LEFT (east side). Plan has the stair NW, which appears on the RIGHT when viewed from the road. Plan order kept; decision needed (OPEN, D7).',
    'Twin 1,000 L OHT tanks modeled at 4.5 ft dia × 4.5 ft ht centered at (4.42, 3.0) and (4.42, 7.5) inside NW mumty roof (ASSUMED, D14).',
    'All floor wall rectangles (floors[].walls) stored directly in geometry_rev_g.json; net clear room areas, 2D wall union areas, and net unassigned residuals are computed independently from those rectangles without any 1000-minus-sum plug (D3).',
  ],
};

// ============================================================================
// SINGLE SOURCE OF TRUTH: DOORS, WINDOWS, SLIDING DOORS, GATES & FURNITURE BBOX
// Used by 2D SVGs, Opening Schedules, 3D scene & V9/V13 programmatic checks
// ============================================================================

export interface DoorScheduleItem {
  id: string;
  floor: 'gf' | 'ff' | 'tf';
  tag: string;
  location: string;
  widthLabel: string;
  heightLabel: string;
  swingNote: string;
  wallEdge: 'north' | 'west' | 'internal';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  hingeX: number;
  hingeY: number;
  closedX: number;
  closedY: number;
  openX: number;
  openY: number;
  sweepFlag: 0 | 1;
  doubleLeaf?: boolean;
  fillUnder: string;
}

export interface SlidingDoorScheduleItem {
  id: string;
  floor: 'gf' | 'ff' | 'tf';
  tag: string;
  location: string;
  widthLabel: string;
  heightLabel: string;
  wallEdge: 'north' | 'west' | 'internal';
  orientation: 'h' | 'v';
  x: number;
  y: number;
  lenFt: number;
}

export interface WindowScheduleItem {
  id: string;
  floor: 'gf' | 'ff' | 'tf';
  tag: string;
  location: string;
  sizeLabel: string;
  wallEdge: 'north' | 'west';
  orientation: 'h' | 'v';
  x: number;
  y: number;
  lenFt: number;
}

export interface FurnitureBox2D {
  id: string;
  floor: 'gf' | 'ff' | 'tf';
  label: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const FLOOR_DOORS_SCHEDULE: Record<'gf' | 'ff' | 'tf', DoorScheduleItem[]> = {
  gf: [
    {
      id: 'gf_d_wtenant',
      floor: 'gf',
      tag: 'GT',
      location: 'West Tenant Stair Gate',
      widthLabel: '3′-0″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Stair Hall (clear of steps)',
      wallEdge: 'west',
      x1: 0,
      y1: 11.75,
      x2: 0,
      y2: 14.75,
      hingeX: 0,
      hingeY: 14.75,
      closedX: 0,
      closedY: 11.75,
      openX: 3.0,
      openY: 14.75,
      sweepFlag: 1,
      fillUnder: '#E7E2D6',
    },
    {
      id: 'gf_d_wowner',
      floor: 'gf',
      tag: 'D1',
      location: 'Owner West Entry',
      widthLabel: '3′-0″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Entry/Living Hall',
      wallEdge: 'west',
      x1: 0,
      y1: 16.5,
      x2: 0,
      y2: 19.5,
      hingeX: 0,
      hingeY: 16.5,
      closedX: 0,
      closedY: 19.5,
      openX: 3.0,
      openY: 16.5,
      sweepFlag: 0,
      fillUnder: '#F3F4F6',
    },
    {
      id: 'gf_d_main',
      floor: 'gf',
      tag: 'D1',
      location: 'North Main Entry (Car Bay → Lobby, Twin-Leaf)',
      widthLabel: '3′-0″ (2×1′-6″)',
      heightLabel: '7′-0″',
      swingNote: 'Twin-leaf 2×1′-6″ inward into g_entry (0.00 ft car-porch intrusion; 1′-11″ rear car clear)',
      wallEdge: 'internal',
      x1: 9.05,
      y1: 15.25,
      x2: 12.05,
      y2: 15.25,
      hingeX: 9.05,
      hingeY: 15.25,
      closedX: 10.55,
      closedY: 15.25,
      openX: 9.05,
      openY: 16.75,
      sweepFlag: 1,
      doubleLeaf: true,
      fillUnder: '#E5E7EB',
    },
    {
      id: 'gf_d_bath1',
      floor: 'gf',
      tag: 'D2',
      location: 'Attached Bath 1',
      widthLabel: '2′-6″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Bath 1 (clear of bed & fixtures)',
      wallEdge: 'internal',
      x1: 21.0,
      y1: 14.375,
      x2: 23.5,
      y2: 14.375,
      hingeX: 21.0,
      hingeY: 14.375,
      closedX: 23.5,
      closedY: 14.375,
      openX: 21.0,
      openY: 11.875,
      sweepFlag: 0,
      fillUnder: '#CFE6F0',
    },
    {
      id: 'gf_d_bed1',
      floor: 'gf',
      tag: 'D1',
      location: 'Bedroom 1 (Queen)',
      widthLabel: '3′-0″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Bedroom 1',
      wallEdge: 'internal',
      x1: 15.5,
      y1: 23.375,
      x2: 18.5,
      y2: 23.375,
      hingeX: 15.5,
      hingeY: 23.375,
      closedX: 18.5,
      closedY: 23.375,
      openX: 15.5,
      openY: 20.375,
      sweepFlag: 0,
      fillUnder: '#DDEFD9',
    },
    {
      id: 'gf_d_master',
      floor: 'gf',
      tag: 'D1',
      location: 'Master Bedroom (SW)',
      widthLabel: '3′-0″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Master Bedroom',
      wallEdge: 'internal',
      x1: 7.5,
      y1: 26.375,
      x2: 10.5,
      y2: 26.375,
      hingeX: 10.5,
      hingeY: 26.375,
      closedX: 7.5,
      closedY: 26.375,
      openX: 10.5,
      openY: 29.375,
      sweepFlag: 0,
      fillUnder: '#DDEFD9',
    },
    {
      id: 'gf_d_bath2',
      floor: 'gf',
      tag: 'D2',
      location: 'Common Bath 2',
      widthLabel: '2′-6″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Bath 2 (clear of WC & Vanity)',
      wallEdge: 'internal',
      x1: 12.0,
      y1: 26.375,
      x2: 14.5,
      y2: 26.375,
      hingeX: 12.0,
      hingeY: 26.375,
      closedX: 14.5,
      closedY: 26.375,
      openX: 12.0,
      openY: 28.875,
      sweepFlag: 1,
      fillUnder: '#CFE6F0',
    },
    {
      id: 'gf_d_ots',
      floor: 'gf',
      tag: 'D2',
      location: 'Kitchen → OTS Wash Shaft',
      widthLabel: '2′-6″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Kitchen (clear of counter)',
      wallEdge: 'internal',
      x1: 15.5,
      y1: 34.2,
      x2: 15.5,
      y2: 36.7,
      hingeX: 15.5,
      hingeY: 34.2,
      closedX: 15.5,
      closedY: 36.7,
      openX: 18.0,
      openY: 34.2,
      sweepFlag: 0,
      fillUnder: '#FBE4D2',
    },
  ],
  ff: [
    {
      id: 'ff_d_guest',
      floor: 'ff',
      tag: 'D1a',
      location: 'Guest Bedroom Entry (2′-9″ OPEN D18)',
      widthLabel: '2′-9″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Guest Bedroom (2′-9″ deviation vs 3′-0″ spec logged OPEN D18; clear of bed & almirah)',
      wallEdge: 'internal',
      x1: STAIR_WELL_FT,
      y1: 12.0,
      x2: STAIR_WELL_FT,
      y2: 14.75,
      hingeX: STAIR_WELL_FT,
      hingeY: 12.0,
      closedX: STAIR_WELL_FT,
      closedY: 14.75,
      openX: STAIR_WELL_FT + 2.75,
      openY: 12.0,
      sweepFlag: 0,
      fillUnder: '#DDEFD9',
    },
    {
      id: 'ff_d_gbath',
      floor: 'ff',
      tag: 'D2',
      location: 'Attached Guest Bath',
      widthLabel: '2′-6″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Guest Bath',
      wallEdge: 'internal',
      x1: 21.0,
      y1: 10.5,
      x2: 23.5,
      y2: 10.5,
      hingeX: 21.0,
      hingeY: 10.5,
      closedX: 23.5,
      closedY: 10.5,
      openX: 21.0,
      openY: 8.0,
      sweepFlag: 0,
      fillUnder: '#CFE6F0',
    },
    {
      id: 'ff_d_1bhk',
      floor: 'ff',
      tag: 'D1',
      location: '1BHK Apartment Entry (Landing → Living)',
      widthLabel: '3′-0″',
      heightLabel: '7′-0″',
      swingNote: 'Outward onto 5′-6″ Shared Landing (clear of treads)',
      wallEdge: 'internal',
      x1: 5.2,
      y1: 17.25,
      x2: 8.2,
      y2: 17.25,
      hingeX: 5.2,
      hingeY: 17.25,
      closedX: 8.2,
      closedY: 17.25,
      openX: 5.2,
      openY: 14.25,
      sweepFlag: 0,
      fillUnder: '#F3F4F6',
    },
    {
      id: 'ff_d_store',
      floor: 'ff',
      tag: 'D1',
      location: 'Owner Store Room',
      widthLabel: '3′-0″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Store Room (clear of shelves)',
      wallEdge: 'internal',
      x1: 18.25,
      y1: 18.2,
      x2: 18.25,
      y2: 21.2,
      hingeX: 18.25,
      hingeY: 18.2,
      closedX: 18.25,
      closedY: 21.2,
      openX: 21.25,
      openY: 18.2,
      sweepFlag: 0,
      fillUnder: '#E9E3F3',
    },
    {
      id: 'ff_d_bed',
      floor: 'ff',
      tag: 'D1',
      location: '1BHK Bedroom (SW)',
      widthLabel: '3′-0″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into 1BHK Bedroom',
      wallEdge: 'internal',
      x1: 7.5,
      y1: 26.375,
      x2: 10.5,
      y2: 26.375,
      hingeX: 10.5,
      hingeY: 26.375,
      closedX: 7.5,
      closedY: 26.375,
      openX: 10.5,
      openY: 29.375,
      sweepFlag: 0,
      fillUnder: '#DDEFD9',
    },
    {
      id: 'ff_d_bath',
      floor: 'ff',
      tag: 'D2',
      location: '1BHK Bath',
      widthLabel: '2′-6″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into 1BHK Bath',
      wallEdge: 'internal',
      x1: 12.0,
      y1: 26.375,
      x2: 14.5,
      y2: 26.375,
      hingeX: 12.0,
      hingeY: 26.375,
      closedX: 14.5,
      closedY: 26.375,
      openX: 12.0,
      openY: 28.875,
      sweepFlag: 1,
      fillUnder: '#CFE6F0',
    },
    {
      id: 'ff_d_ots',
      floor: 'ff',
      tag: 'D2',
      location: '1BHK Kitchen → OTS Wash Shaft',
      widthLabel: '2′-6″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into 1BHK Kitchen',
      wallEdge: 'internal',
      x1: 15.5,
      y1: 34.2,
      x2: 15.5,
      y2: 36.7,
      hingeX: 15.5,
      hingeY: 34.2,
      closedX: 15.5,
      closedY: 36.7,
      openX: 18.0,
      openY: 34.2,
      sweepFlag: 0,
      fillUnder: '#FBE4D2',
    },
  ],
  tf: [
    {
      id: 'tf_d_mumty',
      floor: 'tf',
      tag: 'D1',
      location: 'Mumty → Open Terrace Entry',
      widthLabel: '3′-0″',
      heightLabel: '7′-0″',
      swingNote: 'Outward onto 2′-0″ Terrace Entry & West Terrace',
      wallEdge: 'internal',
      x1: 2.9,
      y1: 15.25,
      x2: 5.9,
      y2: 15.25,
      hingeX: 2.9,
      hingeY: 15.25,
      closedX: 5.9,
      closedY: 15.25,
      openX: 2.9,
      openY: 18.25,
      sweepFlag: 1,
      fillUnder: '#FFFFFF',
    },
    {
      id: 'tf_d_bath',
      floor: 'tf',
      tag: 'D2',
      location: 'Terrace Bath',
      widthLabel: '2′-6″',
      heightLabel: '7′-0″',
      swingNote: 'Inward into Terrace Bath',
      wallEdge: 'internal',
      x1: 12.0,
      y1: 26.375,
      x2: 14.5,
      y2: 26.375,
      hingeX: 12.0,
      hingeY: 26.375,
      closedX: 14.5,
      closedY: 26.375,
      openX: 12.0,
      openY: 28.875,
      sweepFlag: 1,
      fillUnder: '#CFE6F0',
    },
  ],
};

export const FLOOR_SLIDING_DOORS_SCHEDULE: Record<'gf' | 'ff' | 'tf', SlidingDoorScheduleItem[]> = {
  gf: [],
  ff: [
    {
      id: 'ff_sd_north',
      floor: 'ff',
      tag: 'SD1',
      location: 'Guest Bedroom → North Balcony',
      widthLabel: '6′-0″',
      heightLabel: '7′-0″',
      wallEdge: 'internal',
      orientation: 'h',
      x: 10.5,
      y: 3.5,
      lenFt: 6.0,
    },
    {
      id: 'ff_sd_west',
      floor: 'ff',
      tag: 'SD1',
      location: '1BHK Living → Recessed West Balcony',
      widthLabel: '6′-0″',
      heightLabel: '7′-0″',
      wallEdge: 'internal',
      orientation: 'v',
      x: 3.25,
      y: 18.75,
      lenFt: 6.0,
    },
  ],
  tf: [
    {
      id: 'tf_sd_studio',
      floor: 'tf',
      tag: 'SD1',
      location: 'Terrace Studio → Open Terrace',
      widthLabel: '5′-7″',
      heightLabel: '7′-0″',
      wallEdge: 'internal',
      orientation: 'h',
      x: 5.0,
      y: 26.375,
      lenFt: 5.6,
    },
  ],
};

export const FLOOR_WINDOWS_SCHEDULE: Record<'gf' | 'ff' | 'tf', WindowScheduleItem[]> = {
  gf: [
    {
      id: 'gf_w_stair',
      floor: 'gf',
      tag: 'W3',
      location: 'Stair Tower North Wall',
      sizeLabel: '4′-0″ × 5′-0″',
      wallEdge: 'north',
      orientation: 'h',
      x: 2.4,
      y: 0,
      lenFt: 4.0,
    },
    {
      id: 'gf_w1_liv',
      floor: 'gf',
      tag: 'W1',
      location: 'Living West Wall (24″ Chajja)',
      sizeLabel: '5′-0″ × 4′-6″',
      wallEdge: 'west',
      orientation: 'v',
      x: 0,
      y: 20.5,
      lenFt: 5.0,
    },
    {
      id: 'gf_w2_master',
      floor: 'gf',
      tag: 'W2',
      location: 'Master Bed West High-Sill (24″ Chajja)',
      sizeLabel: '4′-0″ × 2′-6″',
      wallEdge: 'west',
      orientation: 'v',
      x: 0,
      y: 28.5,
      lenFt: 4.0,
    },
  ],
  ff: [
    {
      id: 'ff_w_ac',
      floor: 'ff',
      tag: 'WPC',
      location: 'AC / Utility Nook North Louver Bay',
      sizeLabel: '3′-10″ × 8′-0″',
      wallEdge: 'north',
      orientation: 'h',
      x: 18.6,
      y: 0,
      lenFt: 3.8,
    },
    {
      id: 'ff_w2_bed',
      floor: 'ff',
      tag: 'W2',
      location: '1BHK Bed West High-Sill (24″ Chajja)',
      sizeLabel: '4′-0″ × 2′-6″',
      wallEdge: 'west',
      orientation: 'v',
      x: 0,
      y: 28.5,
      lenFt: 4.0,
    },
  ],
  tf: [
    {
      id: 'tf_w2_studio',
      floor: 'tf',
      tag: 'W2',
      location: 'Terrace Studio West High-Sill (24″ Chajja)',
      sizeLabel: '4′-0″ × 2′-6″',
      wallEdge: 'west',
      orientation: 'v',
      x: 0,
      y: 28.5,
      lenFt: 4.0,
    },
  ],
};

export interface GateScheduleItem {
  id: string;
  floor: 'gf';
  tag: string;
  location: string;
  sizeLabel: string;
}

export const FLOOR_GATES_SCHEDULE: GateScheduleItem[] = [
  { id: 'gf_g_car', floor: 'gf', tag: 'G1', location: 'Car Porch North Sliding Gate', sizeLabel: '9′-0″ × 5′-6″' },
  { id: 'gf_g_2w', floor: 'gf', tag: 'G2', location: '2-Wheeler North Gate', sizeLabel: '5′-0″ × 5′-6″' },
];

/** Exact furniture bounding footprints for V13 programmatic door-swing collision check */
export const FLOOR_FURNITURE_BOXES: FurnitureBox2D[] = [
  // Ground Floor
  { id: 'gf_furn_car', floor: 'gf', label: 'Brezza/Thar Car Bay Slot', x0: 10.75, y0: 0.25, x1: 16.75, y1: 13.3333 },
  { id: 'gf_furn_mandir', floor: 'gf', label: 'Mandir Cabinet', x0: 13.3, y0: 15.45, x1: 14.95, y1: 18.05 },
  { id: 'gf_furn_sofa', floor: 'gf', label: 'GF L-Sofa', x0: 0.9, y0: 21.3, x1: 6.7, y1: 26.0 },
  { id: 'gf_furn_tv', floor: 'gf', label: 'GF TV Console', x0: 3.5, y0: 18.4, x1: 7.7, y1: 19.6 },
  { id: 'gf_furn_dining', floor: 'gf', label: 'GF Dining Set', x0: 9.8, y0: 19.6, x1: 14.0, y1: 24.4 },
  { id: 'gf_furn_bed1', floor: 'gf', label: 'Bed 1 Queen', x0: 18.6, y0: 15.3, x1: 24.8, y1: 20.2 },
  { id: 'gf_furn_bed1_w', floor: 'gf', label: 'Bed 1 Wardrobe', x0: 19.0, y0: 21.3, x1: 24.5, y1: 23.1 },
  { id: 'gf_furn_bath1_wc', floor: 'gf', label: 'Bath 1 WC & Shower', x0: 20.8, y0: 7.8, x1: 24.8, y1: 10.4 },
  { id: 'gf_furn_bath1_van', floor: 'gf', label: 'Bath 1 Vanity', x0: 23.6, y0: 10.3, x1: 24.9, y1: 12.0 },
  { id: 'gf_furn_master_w', floor: 'gf', label: 'Master Wardrobe', x0: 0.8, y0: 26.7, x1: 7.0, y1: 28.7 },
  { id: 'gf_furn_master_bed', floor: 'gf', label: 'Master King Bed', x0: 2.6, y0: 30.2, x1: 8.6, y1: 36.7 },
  { id: 'gf_furn_bath2_wc', floor: 'gf', label: 'Bath 2 WC & Vanity', x0: 11.4, y0: 29.3, x1: 15.3, y1: 31.3 },
  { id: 'gf_furn_kit_fridge', floor: 'gf', label: 'GF Fridge', x0: 15.7, y0: 30.3, x1: 17.7, y1: 32.4 },
  { id: 'gf_furn_kit_cntr', floor: 'gf', label: 'GF Kitchen L-Counter', x0: 18.35, y0: 26.6, x1: 22.6, y1: 37.2 },
  // First Floor
  { id: 'ff_furn_guest_bed', floor: 'ff', label: 'Guest King Bed', x0: 9.2, y0: 4.7, x1: 15.7, y1: 10.7 },
  { id: 'ff_furn_guest_alm', floor: 'ff', label: 'Guest Almirah', x0: 12.1, y0: 13.0, x1: 18.0, y1: 15.0 },
  { id: 'ff_furn_gbath_wc', floor: 'ff', label: 'Guest Bath WC & Shower', x0: 20.8, y0: 3.7, x1: 24.8, y1: 6.3 },
  { id: 'ff_furn_gbath_van', floor: 'ff', label: 'Guest Bath Vanity', x0: 23.6, y0: 6.4, x1: 24.9, y1: 8.1 },
  { id: 'ff_furn_store_sh', floor: 'ff', label: 'Store Shelves', x0: 23.2, y0: 15.9, x1: 24.8, y1: 22.7 },
  { id: 'ff_furn_tliv_sofa', floor: 'ff', label: '1BHK Sofa', x0: 4.5, y0: 21.5, x1: 10.5, y1: 25.8 },
  { id: 'ff_furn_fbed_w', floor: 'ff', label: '1BHK Wardrobe', x0: 0.8, y0: 26.7, x1: 7.0, y1: 28.7 },
  { id: 'ff_furn_fbed', floor: 'ff', label: '1BHK King Bed', x0: 2.6, y0: 30.2, x1: 8.6, y1: 36.7 },
  { id: 'ff_furn_fbath_wc', floor: 'ff', label: '1BHK Bath WC & Vanity', x0: 11.4, y0: 29.3, x1: 15.3, y1: 31.3 },
  { id: 'ff_furn_kit_cntr', floor: 'ff', label: '1BHK Kitchen Counter', x0: 18.35, y0: 26.6, x1: 22.6, y1: 37.2 },
  // Terrace Floor
  { id: 'tf_furn_west', floor: 'tf', label: 'West Terrace Planters & Chairs', x0: 0.8, y0: 18.6, x1: 4.5, y1: 24.8 },
  { id: 'tf_furn_studio_w', floor: 'tf', label: 'Studio Wardrobe', x0: 0.8, y0: 26.7, x1: 4.8, y1: 28.7 },
  { id: 'tf_furn_studio_bed', floor: 'tf', label: 'Studio Queen Bed', x0: 3.1, y0: 30.2, x1: 8.1, y1: 36.7 },
  { id: 'tf_furn_bath_wc', floor: 'tf', label: 'Terrace Bath WC & Vanity', x0: 11.4, y0: 29.3, x1: 15.3, y1: 31.3 },
];

export interface WallRect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface NetAreaReconciliation {
  plotSqft: number;
  grossLabelledSqft: number;
  netClearLabelledSqft: number;
  wallAreaSqft: number;
  netResidualSqft: number;
  exactSumSqft: number;
  roundedSumSqft: number;
  unlabelledGapSqft: number;
  roomNetById: Record<string, number>;
}

/**
 * Pure disjoint sweep-line decomposition of [0, 25] x [0, 40] (1,000.0 sq ft)
 * directly from the floor's rooms[] and walls[] rectangles.
 * Every bucket (netClearLabelledSqft, wallAreaSqft, netResidualSqft) is summed
 * independently from disjoint cells — zero subtraction plug.
 */
export function computeDisjointAreaBreakdown(
  rooms: RoomSpec[],
  walls: WallRect[],
): NetAreaReconciliation {
  const xs = new Set<number>([0, 25]);
  const ys = new Set<number>([0, 40]);
  for (const r of rooms) {
    xs.add(r.x_ft);
    xs.add(r.x_ft + r.w_ft);
    ys.add(r.y_ft);
    ys.add(r.y_ft + r.h_ft);
  }
  for (const w of walls) {
    xs.add(Math.max(0, Math.min(25, w.x0)));
    xs.add(Math.max(0, Math.min(25, w.x1)));
    ys.add(Math.max(0, Math.min(40, w.y0)));
    ys.add(Math.max(0, Math.min(40, w.y1)));
  }
  const sx = [...xs].sort((a, b) => a - b);
  const sy = [...ys].sort((a, b) => a - b);

  let rawWall = 0;
  let rawLabelled = 0;
  let rawResidual = 0;
  let rawGap = 0;
  const rawRoomById: Record<string, number> = {};
  for (const r of rooms) rawRoomById[r.id] = 0;

  for (let i = 0; i < sx.length - 1; i++) {
    const dx = sx[i + 1] - sx[i];
    if (dx < 1e-9) continue;
    const mx = (sx[i] + sx[i + 1]) / 2;
    for (let j = 0; j < sy.length - 1; j++) {
      const dy = sy[j + 1] - sy[j];
      if (dy < 1e-9) continue;
      const my = (sy[j] + sy[j + 1]) / 2;
      const cell = dx * dy;
      if (walls.some((w) => mx >= w.x0 && mx <= w.x1 && my >= w.y0 && my <= w.y1)) {
        rawWall += cell;
      } else {
        const rm = rooms.find(
          (r) => mx >= r.x_ft && mx <= r.x_ft + r.w_ft && my >= r.y_ft && my <= r.y_ft + r.h_ft,
        );
        if (rm) {
          rawRoomById[rm.id] += cell;
          if (rm.kind === 'residual') rawResidual += cell;
          else rawLabelled += cell;
        } else {
          rawResidual += cell;
          rawGap += cell;
        }
      }
    }
  }

  let grossLabelledRaw = 0;
  for (const r of rooms) {
    if (r.kind !== 'residual') grossLabelledRaw += r.w_ft * r.h_ft;
  }

  const grossLabelledSqft = Number(grossLabelledRaw.toFixed(1));
  const netClearLabelledSqft = Number(rawLabelled.toFixed(1));
  const wallAreaSqft = Number(rawWall.toFixed(1));
  const netResidualSqft = Number(rawResidual.toFixed(1));
  const exactSumSqft = Number((rawLabelled + rawWall + rawResidual).toFixed(2));
  const roundedSumSqft = Number((netClearLabelledSqft + wallAreaSqft + netResidualSqft).toFixed(1));
  const unlabelledGapSqft = Number(rawGap.toFixed(2));
  const roomNetById: Record<string, number> = {};
  for (const r of rooms) {
    roomNetById[r.id] = Number(rawRoomById[r.id].toFixed(1));
  }

  return {
    plotSqft: 1000.0,
    grossLabelledSqft,
    netClearLabelledSqft,
    wallAreaSqft,
    netResidualSqft,
    exactSumSqft,
    roundedSumSqft,
    unlabelledGapSqft,
    roomNetById,
  };
}

export const GEOMETRY_REV_G: GeometryRevG = {
  ...RAW_GEOMETRY_REV_G,
  floors: RAW_GEOMETRY_REV_G.floors.map((fl) => {
    const typedRooms = fl.rooms as RoomSpec[];
    const calc = computeDisjointAreaBreakdown(typedRooms, fl.walls);
    return {
      key: fl.key,
      label: fl.label,
      level: fl.level,
      gross_room_boxes_sqft: calc.grossLabelledSqft,
      net_clear_labelled_sqft: calc.netClearLabelledSqft,
      wall_area_sqft: calc.wallAreaSqft,
      net_residual_sqft: calc.netResidualSqft,
      computed_exact_sum_sqft: calc.exactSumSqft,
      computed_rounded_sum_sqft: calc.roundedSumSqft,
      walls: fl.walls,
      rooms: typedRooms.map((rm) => ({
        ...rm,
        gross_box_sqft: Number((rm.w_ft * rm.h_ft).toFixed(1)),
        net_clear_sqft: calc.roomNetById[rm.id] ?? 0,
      })),
    };
  }),
};

/** Returns physical masonry wall footprints stored in GEOMETRY_REV_G.floors[].walls. */
export function getFloorWallRects(floorKey: 'gf' | 'ff' | 'tf'): WallRectSpec[] {
  const fl = GEOMETRY_REV_G.floors.find((f) => f.key === floorKey);
  return fl ? fl.walls : [];
}

/** Disjoint decomposition reading directly from JSON floor rooms[] and walls[]. */
export function computeNetClearAreaBreakdown(
  floorKey: 'gf' | 'ff' | 'tf',
  roomsOverride?: RoomSpec[],
  wallsOverride?: WallRect[],
): NetAreaReconciliation {
  const fl = GEOMETRY_REV_G.floors.find((f) => f.key === floorKey);
  const rooms = roomsOverride ?? fl?.rooms ?? [];
  const walls = wallsOverride ?? fl?.walls ?? [];
  return computeDisjointAreaBreakdown(rooms, walls);
}

export function formatFeetInches(feet: number): string {
  const sign = feet < 0 ? '−' : '';
  const abs = Math.abs(feet);
  const wholeFeet = Math.floor(abs + 1e-6);
  const inchesRaw = (abs - wholeFeet) * 12;
  const roundedInches = Math.round(inchesRaw * 2) / 2;
  if (roundedInches >= 12) {
    return `${sign}${wholeFeet + 1}′-0″`;
  }
  const inchStr = Number.isInteger(roundedInches)
    ? `${roundedInches}`
    : roundedInches.toFixed(1).replace(/\.0$/, '');
  return `${sign}${wholeFeet}′-` + `${inchStr}″`;
}

/** Formats dimensions strictly in L × B (longer dimension × shorter dimension) */
export function formatLxB(wFt: number, hFt: number): string {
  const l = Math.max(wFt, hFt);
  const b = Math.min(wFt, hFt);
  return `${formatFeetInches(l)} × ${formatFeetInches(b)}`;
}

export const ROOM_TINTS: Record<RoomKind, string> = {
  living: '#FBEFD2',
  bed: '#DDEFD9',
  wet: '#CFE6F0',
  store: '#E9E3F3',
  bal: '#F3E2C7',
  stair: '#E7E2D6',
  car: '#E5E7EB',
  open: '#FFFFFF',
  vent: '#BFE3F2',
  pooja: '#FCD9A8',
  util: '#E2E8F0',
  circ: '#F3F4F6',
  residual: '#F1F5F9',
};

export const MATERIAL_PALETTE = {
  externalWall: '#F7F1E6',
  woodTeak: '#B45309',
  woodDark: '#78350F',
  terracottaBase: '#9A3412',
  wpcLouvers: '#B7791F',
  gateMsSlate: '#475569',
  gateMsDark: '#334155',
  glassRail: '#BAE6FD',
  windowFrame: '#1E293B',
  chajjaConcrete: '#1F2937',
  parapetCap: '#CBD5E1',
  ohtScreen: '#1E293B',
  sofaFabric: '#E7E5E4',
  sofaFrame: '#57534E',
  bedLinen: '#DDEFD9',
  headboardGreen: '#166534',
  graniteCounter: '#E5E7EB',
  sanitaryCeramic: '#FFFFFF',
  greeneryDark: '#166534',
  greeneryLight: '#86EFAC',
} as const;

export interface CameraViewPreset {
  id: string;
  index: number;
  name: string;
  shortName: string;
  specPosition: [number, number, number];
  specTarget: [number, number, number];
  lensMm: number;
  notes: string;
}

export const CAMERA_VIEWS: CameraViewPreset[] = [
  {
    id: 'view_1',
    index: 1,
    name: 'NW street eye-level',
    shortName: '1 · NW Corner',
    specPosition: [-40, -60, 5.5],
    specTarget: [12, 20, 12],
    lensMm: 35,
    notes: 'Shows north front, 10′ west lane, and 8′-10″ terracotta jaali stair tower',
  },
  {
    id: 'view_2',
    index: 2,
    name: 'North front',
    shortName: '2 · North Front',
    specPosition: [12.5, -70, 6],
    specTarget: [12.5, 20, 14],
    lensMm: 50,
    notes: 'Frontal view looking south — 8′-10″ NW stair tower on right side',
  },
  {
    id: 'view_3',
    index: 3,
    name: 'West lane',
    shortName: '3 · West Lane',
    specPosition: [-60, 20, 6],
    specTarget: [0, 20, 14],
    lensMm: 35,
    notes: 'Shows west façade, recessed 1BHK balcony, and south terrace studio',
  },
  {
    id: 'view_4',
    index: 4,
    name: 'Aerial corner',
    shortName: '4 · Aerial',
    specPosition: [-45, -45, 110],
    specTarget: [12, 20, 14],
    lensMm: 35,
    notes: 'Bird’s-eye massing, open terrace, 3′×3′ skylight, and OHT screen',
  },
  {
    id: 'view_5',
    index: 5,
    name: 'Rear SE check',
    shortName: '5 · Rear SE',
    specPosition: [80, 60, 45],
    specTarget: [12, 20, 14],
    lensMm: 35,
    notes: 'Verifies blank east & south neighbour walls (0 openings) and rear massing',
  },
  {
    id: 'view_6',
    index: 6,
    name: 'Terrace interior',
    shortName: '6 · Terrace',
    specPosition: [15, 5, 28.5],
    specTarget: [5, 28, 25.5],
    lensMm: 28,
    notes: 'Eye-level on open terrace (+22′-6″ + 6′), skylight curb, studio & bar',
  },
];

export interface CutawayViewPreset {
  id: string;
  name: string;
  shortName: string;
  cutaway: 'gf' | 'ff' | 'tf';
  specPosition: [number, number, number];
  specTarget: [number, number, number];
  lensMm: number;
}

export const CUTAWAY_VIEWS: CutawayViewPreset[] = [
  {
    id: 'iso_gf',
    name: 'Ground Floor Isometric Cutout',
    shortName: 'GF Cutout',
    cutaway: 'gf',
    specPosition: [-32, -34, 42],
    specTarget: [12.5, 20, 5],
    lensMm: 35,
  },
  {
    id: 'iso_ff',
    name: 'First Floor Isometric Cutout',
    shortName: 'FF Cutout',
    cutaway: 'ff',
    specPosition: [-32, -34, 52],
    specTarget: [12.5, 20, 15],
    lensMm: 35,
  },
  {
    id: 'iso_tf',
    name: 'Terrace Floor Isometric Cutout',
    shortName: 'TF Cutout',
    cutaway: 'tf',
    specPosition: [-32, -34, 62],
    specTarget: [12.5, 20, 25],
    lensMm: 35,
  },
];

