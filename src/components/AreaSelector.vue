<!-- 地区选择器 -->
<script setup lang="ts">
import {
  areaListChild,
  areaListTop,
  areaSelectedChild,
  areaSelectedTop,
  areaSelectorDom,
} from 'src/api/area'
import {
  easterEggMotionClass,
  easterEggMotionDom,
} from 'src/hooks/useEasterEgg'
import { useAreaSelection } from '../hooks/useAreaSelection'

const baseUrl = import.meta.env.BASE_URL

const {
  areaSelectorShow,
  childAreaShow,
  childAreaHide,
  switchAreaShow,
  changeArea,
  changeChildArea,
  checkChildArea,
  getCssCode,
} = useAreaSelection()
</script>

<template>
  <!-- 电脑版 -->
  <div class="area_selector">
    <div class="area_selector_container">
      <!-- 右方地区信息和切换部分 -->
      <div
        v-if="areaSelectedTop.name != undefined"
        class="area_selector_fold"
        @click.stop="switchAreaShow"
      >
        <div class="row">
          <div class="area_info">
            <div class="row justify-end" style="margin-top: 10rem">
              <div
                class="row items-center area_switch_btn orientation-landscape"
              >
                <span class="area_switch_btn_icon" />
                <span class="area_switch_btn_text area_switch_btn_text">
                  更换地区
                </span>
              </div>
              <div class="area_name">
                {{ areaSelectedTop.name }}
              </div>
            </div>
            <div class="selected_area_child_name">
              {{ areaSelectedChild.name }}
            </div>
          </div>
          <div class="area_icon">
            <div
              class="color_bg"
              :class="`area_${getCssCode(areaSelectedTop.code)}`"
            />
            <q-img
              :src="`${baseUrl}imgs/icons/${getCssCode(
                areaSelectedTop.code,
              )}_off.png`"
              spinner-color="white"
            />
          </div>
        </div>
      </div>

      <!-- 地区选择器的展开部分 -->
      <div
        class="area_selector_unfold orientation-landscape"
        :class="{ on: areaSelectorShow }"
      >
        <span class="area_selector_background" />
        <span class="area_selector_line">
          <span
            ref="easterEggMotionDom"
            class="area_selector_icon"
            :class="easterEggMotionClass"
          />
        </span>

        <div class="parent_selector row justify-center">
          <div class="row" style="column-gap: 20rem">
            <div
              v-for="(item, index) in areaListTop"
              :key="index"
              class="row area_type_container items-center justify-center"
              :class="{ on: areaSelectedTop.id == item.id }"
              @click.stop="changeArea(item)"
              @mouseenter="
                checkChildArea(areaSelectedTop.id == item.id)
              "
              @mouseleave="checkChildArea(true)"
            >
              <div
                :class="`area_icon_bg area_${getCssCode(item.code)}`"
              />
              <div :class="`active_bg area_${getCssCode(item.code)}`" />
              <div :class="`active area_${getCssCode(item.code)}`" />
              <q-img
                class="area_icon"
                :src="`${baseUrl}imgs/icons/${getCssCode(item.code)}_off.png`"
                no-spinner
              />
            </div>
          </div>
        </div>
        <!-- 展开部分的子地区部分 -->
        <div
          class="child_selector row justify-center q-mt-sm"
          :class="{
            onshow: areaSelectorShow,
            on: childAreaShow,
            off: childAreaHide,
          }"
        >
          <div class="col-12 row justify-center">
            <div class="area_name">
              <span>{{ areaSelectedTop.name }}</span>
            </div>
          </div>
          <div class="child_area_list col-6 row justify-center items-center">
            <div
              v-for="(item, index) in areaListChild"
              :key="index"
              class="child_area col-shrink"
              :class="{ on: areaSelectedChild.id == item.id }"
              @click.stop="changeChildArea(item)"
            >
              <p>
                {{ item.name }}
              </p>
            </div>
          </div>
        </div>
      </div>
      <teleport :to="areaSelectorDom">
        <div class="area_selector_unfold orientation-portrait">
          <!-- 父级地区选择器 -->
          <div class="parent_selector">
            <div
              v-for="(item, index) in areaListTop"
              :key="index"
              class="area_button"
              :class="{ on: areaSelectedTop.id == item.id }"
              @click.stop="changeArea(item, true)"
            >
              <div class="area_icon">
                <div :class="`bg area_${getCssCode(item.code)}`" />
                <q-img
                  class="icon"
                  :src="`${baseUrl}imgs/icons/${getCssCode(item.code)}_off.png`"
                  no-spinner
                />
              </div>

              <!-- 子级地区选择器 -->
              <div
                v-if="areaSelectedTop.id == item.id"
                class="child_selector"
                :class="{
                  on: areaSelectorShow,
                  off: !areaSelectorShow,
                }"
              >
                <div class="child_area_list">
                  <div
                    v-for="(child, index) in areaListChild"
                    :key="index"
                    class="child_area"
                    :class="{ on: areaSelectedChild.id == child.id }"
                    @click.stop="changeChildArea(child)"
                  >
                    {{ child.name }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </teleport>
    </div>
  </div>
</template>
